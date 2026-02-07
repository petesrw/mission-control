
const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const DB_PATH = 'mission-control.db';
const db = new Database(DB_PATH);

console.log('--- All OpenClaw Sessions ---');
const sessions = db.prepare('SELECT * FROM openclaw_sessions').all();
console.log(JSON.stringify(sessions, null, 2));

console.log('--- Task Info ---');
const task = db.prepare('SELECT id, title, status FROM tasks WHERE id = ?').get('cd7373ad-2f47-4fd0-b85c-45a073dda0f7');
console.log('Task:', task);
