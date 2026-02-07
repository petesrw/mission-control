
import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { getOpenClawClient } from '@/lib/openclaw/client';
import type { TaskActivity, OpenClawHistoryMessage } from '@/lib/types';

/**
 * GET /api/tasks/[id]/logs
 * Retrieves combined logs from:
 * 1. Local DB task_activities table
 * 2. Live OpenClaw session history (if active session exists)
 */
export async function GET(
    request: NextRequest,
    { params }: { params: { id: string } }
) {
    const taskId = params.id;
    const db = getDb();

    try {
        // 1. Get local activities
        const activities = db.prepare(`
      SELECT 
        a.*,
        ag.id as agent_id,
        ag.name as agent_name,
        ag.avatar_emoji as agent_avatar_emoji
      FROM task_activities a
      LEFT JOIN agents ag ON a.agent_id = ag.id
      WHERE a.task_id = ?
      ORDER BY a.created_at DESC
    `).all(taskId) as any[];

        // Transform local activities
        const localLogs: TaskActivity[] = activities.map(row => ({
            id: row.id,
            task_id: row.task_id,
            agent_id: row.agent_id,
            activity_type: row.activity_type,
            message: row.message,
            metadata: row.metadata,
            created_at: row.created_at,
            agent: row.agent_id ? {
                id: row.agent_id,
                name: row.agent_name,
                avatar_emoji: row.agent_avatar_emoji,
                role: '', status: 'working', is_master: false, workspace_id: 'default', description: '', created_at: '', updated_at: ''
            } : undefined,
        }));

        // 2. Get OpenClaw live history
        // Find active session for this task
        const session = db.prepare(`
      SELECT openclaw_session_id, agent_id FROM openclaw_sessions 
      WHERE task_id = ? AND status = 'active' 
      ORDER BY created_at DESC LIMIT 1
    `).get(taskId) as { openclaw_session_id: string, agent_id: string } | undefined;

        let openclawLogs: any[] = [];

        if (session) {
            try {
                const client = getOpenClawClient();
                if (!client.isConnected()) {
                    await client.connect();
                }

                // Call chat.history
                const history = await client.call<{ messages: any[] }>('chat.history', {
                    sessionKey: session.openclaw_session_id,
                    limit: 50
                });

                // Get agent details for display
                const agent = db.prepare('SELECT * FROM agents WHERE id = ?').get(session.agent_id) as any;

                if (history && history.messages) {
                    openclawLogs = history.messages
                        .filter((msg: any) => msg.role === 'assistant') // Only show assistant actions/responses
                        .map((msg: any) => {
                            // content is array of parts or string
                            let text = '';
                            if (Array.isArray(msg.content)) {
                                text = msg.content.map((c: any) => c.text || '').join(' ');
                            } else {
                                text = msg.content || '';
                            }

                            // Skip empty or protocol messages (ack, etc) if any
                            if (!text.trim()) return null;

                            return {
                                id: `oc-${msg.timestamp || Date.now()}-${Math.random()}`,
                                task_id: taskId,
                                agent_id: session.agent_id,
                                activity_type: 'updated', // Generic update type
                                message: text,
                                metadata: null,
                                created_at: new Date(msg.timestamp || Date.now()).toISOString(),
                                agent: agent ? {
                                    id: agent.id,
                                    name: agent.name,
                                    avatar_emoji: agent.avatar_emoji,
                                    role: agent.role,
                                    status: 'working',
                                    is_master: false,
                                    workspace_id: 'default',
                                    description: '', created_at: '', updated_at: ''
                                } : undefined,
                                is_live: true // Flag to indicate live log
                            };
                        })
                        .filter(Boolean);
                }
            } catch (err) {
                console.error('Failed to fetch OpenClaw history:', err);
                // Continue with just local logs if remote fails
            }
        }

        // 3. Merge and Sort
        // Combine both lists
        const allLogs = [...localLogs, ...openclawLogs];

        // Sort by created_at DESC
        allLogs.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

        return NextResponse.json(allLogs);
    } catch (error) {
        console.error('Error in logs endpoint:', error);
        return NextResponse.json({ error: 'Failed' }, { status: 500 });
    }
}
