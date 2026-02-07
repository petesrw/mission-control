
const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const DB_PATH = 'mission-control.db';
const db = new Database(DB_PATH);

const taskId = 'cd7373ad-2f47-4fd0-b85c-45a073dda0f7';
const sessionKey = 'mission-control-clarity'; // From previous debug output

const session = db.prepare('SELECT * FROM openclaw_sessions WHERE openclaw_session_id = ?').get(sessionKey);

if (session) {
    console.log(`Updating session ${session.id} to link to task ${taskId}...`);
    db.prepare('UPDATE openclaw_sessions SET task_id = ? WHERE id = ?').run(taskId, session.id);
    console.log('Update complete.');
    
    const verify = db.prepare('SELECT * FROM openclaw_sessions WHERE id = ?').get(session.id);
    console.log('Verified:', verify);
} else {
    console.error('Session not found!');
}
