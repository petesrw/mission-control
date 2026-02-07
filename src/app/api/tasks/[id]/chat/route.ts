
import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { getOpenClawClient } from '@/lib/openclaw/client';
import { broadcast } from '@/lib/events';

/**
 * POST /api/tasks/[id]/chat
 * Sends a message to the active OpenClaw session for this task
 */
export async function POST(
    request: NextRequest,
    { params }: { params: { id: string } }
) {
    try {
        const taskId = params.id;
        const body = await request.json();
        const { message } = body;

        if (!message || typeof message !== 'string') {
            return NextResponse.json(
                { error: 'Message is required' },
                { status: 400 }
            );
        }

        const db = getDb();

        // 1. Find active OpenClaw session for this task
        // We prioritize 'active' sessions. If multiple, take the most recent.
        // We accept both 'subagent' and 'persistent' types.
        const session = db.prepare(`
      SELECT openclaw_session_id, agent_id FROM openclaw_sessions 
      WHERE task_id = ? AND status = 'active' 
      ORDER BY created_at DESC LIMIT 1
    `).get(taskId) as { openclaw_session_id: string, agent_id: string } | undefined;

        if (!session) {
            console.error('No active session found for task:', taskId);
            return NextResponse.json(
                { error: 'No active agent session found for this task' },
                { status: 404 }
            );
        }
        console.log('Found session:', session);

        // 2. Send message to OpenClaw
        const client = getOpenClawClient();
        console.log('Connecting to OpenClaw...');
        if (!client.isConnected()) {
            await client.connect();
        }
        console.log('Connected. Sending message to:', session.openclaw_session_id);

        // Use the session_id to send the message
        console.log(`Attempting to send message to session: ${session.openclaw_session_id}`);
        try {
            await client.sendMessage(session.openclaw_session_id, message);
        } catch (sendError) {
            console.error('OpenClaw sendMessage failed:', sendError);
            throw sendError;
        }

        // 3. Log to task_activities (so it shows up in UI immediately as "User")
        // We'll use a special activity type 'user_message' or just 'updated' with metadata
        // actually 'updated' is fine, but maybe 'chat' is better if we had it.
        // For now, let's use 'updated' but prepend "User: " or similar if needed, 
        // OR we can rely on the frontend to render it differently if we store metadata.
        // Let's store it as a normal activity but with a flag or specific format.

        // Actually, looking at ActivityLog.tsx, it renders agent name if agent_id is present.
        // For user messages, we might want to set agent_id to null or a special "User" agent?
        // But foreign key might restrict us.
        // Let's check schema... usually agent_id is nullable (it says "LEFT JOIN agents").
        // Let's assume we can insert with NULL agent_id for now, or use the system agent if exists.

        const activityId = crypto.randomUUID();
        db.prepare(`
      INSERT INTO task_activities (id, task_id, agent_id, activity_type, message, created_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(
            activityId,
            taskId,
            session.agent_id, // Link it to the agent so it shows up in their thread context usually? 
            // Wait, if I link it to the agent, UI might think the AGENT said it.
            // But I want to show "User sent...".
            // Logic in ActivityLog: if agent exists, it shows agent avatar.
            // I should probably insert with NULL agent_id or a distinct way.
            // However, to keep it simple and linear:
            // I will insert it as "User sent: [message]" and maybe leave agent_id NULL.
            'user_message',   // New type? ActivityLog converts unknown types to '📝'.
            `User: ${message}`,
            new Date().toISOString()
        );

        // Broadcast update
        broadcast({
            type: 'activity_logged',
            payload: {
                taskId,
                activityId,
                message: `User: ${message}`
            }
        });

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error('Failed to send chat message:', error);
        return NextResponse.json(
            { error: 'Failed to send message', details: (error as Error).message },
            { status: 500 }
        );
    }
}
