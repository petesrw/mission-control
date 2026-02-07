import { getOpenClawClient } from './client';
import { getDb } from '../db';
import { v4 as uuidv4 } from 'uuid';

let isRegistered = false;

export function registerOpenClawListeners() {
    if (isRegistered) {
        return;
    }

    const client = getOpenClawClient();
    console.log('[OpenClaw Listener] Registering event listeners...');

    client.on('chat', async (params: any) => {
        await handleOpenClawEvent('comment', params);
    });

    client.on('thought', async (params: any) => {
        await handleOpenClawEvent('thought', params);
    });

    client.on('tool', async (params: any) => {
        // params might be { tool: 'readFile', input: {...}, result: ... } 
        // We need to distinguish 'tool_use' (start) vs 'tool_result' (end) if possible, 
        // or just log what we get.
        // For now, let's assume 'tool' event is "tool execution started" or "tool used".
        await handleOpenClawEvent('tool_use', params);
    });

    // Also listen for generic 'activity' if available
    client.on('activity', async (params: any) => {
        // Filter out what we already handled?
        // For now just log distinct types if we can identify them
        if (params.type === 'thought') await handleOpenClawEvent('thought', params);
        else if (params.type === 'tool') await handleOpenClawEvent('tool_use', params);
    });

    isRegistered = true;
    console.log('[OpenClaw Listener] Listeners registered.');
}

import fs from 'fs';
import path from 'path';

async function handleOpenClawEvent(type: 'comment' | 'thought' | 'tool_use', params: any) {
    const logParams = JSON.stringify(params, null, 2);
    console.log(`[OpenClaw Listener] Received ${type} event:`, logParams);

    // Write to debug log file
    try {
        fs.appendFileSync(path.join(process.cwd(), 'debug-listener.log'), `[${new Date().toISOString()}] Received ${type} event: ${logParams}\n`);
    } catch (e) {
        console.error('Failed to write to debug log:', e);
    }

    try {
        const db = getDb();
        const sessionKey = params.sessionKey || params.sessionId || params.id;

        if (!sessionKey) {
            console.warn('[OpenClaw Listener] No sessionKey in params:', params);
            return;
        }

        let session = db.prepare('SELECT * FROM openclaw_sessions WHERE openclaw_session_id = ?').get(sessionKey) as { task_id: string } | undefined;

        if (!session && typeof sessionKey === 'string' && sessionKey.includes(':')) {
            const parts = sessionKey.split(':');
            const potentialUuid = parts[parts.length - 1];
            session = db.prepare('SELECT * FROM openclaw_sessions WHERE openclaw_session_id = ?').get(potentialUuid) as { task_id: string } | undefined;
        }

        if (session) {
            const taskId = session.task_id;
            let messageContent = '';

            if (type === 'comment') {
                messageContent = typeof params.message === 'string' ? params.message : params.message?.content || JSON.stringify(params.message);
                const role = params.message?.role || 'assistant';
                if (role !== 'assistant' && role !== 'system') return; // Skip user messages
            } else if (type === 'thought') {
                messageContent = params.thought || params.content || 'Thinking...';
            } else if (type === 'tool_use') {
                messageContent = `Running tool: ${params.tool || params.name || 'Unknown'}`;
            }

            const activityId = uuidv4();
            db.prepare(`
                  INSERT INTO task_activities (id, task_id, activity_type, message, metadata, created_at)
                  VALUES (?, ?, ?, ?, ?, datetime('now'))
             `).run(
                activityId,
                taskId,
                type,
                messageContent,
                JSON.stringify(params)
            );
        } else {
            console.warn('[OpenClaw Listener] No session found for key:', sessionKey);
        }
    } catch (error) {
        console.error(`[OpenClaw Listener] Error handling ${type} event:`, error);
    }
}
