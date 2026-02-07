
const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

// Simple env parser
const envPath = path.join(__dirname, '../.env.local');
const envContent = fs.existsSync(envPath) ? fs.readFileSync(envPath, 'utf8') : '';
const env = {};
envContent.split(/\r?\n/).forEach(line => {
  line = line.trim();
  if (!line || line.startsWith('#')) return;
  const match = line.match(/^([^=]+)=(.*)$/);
  if (match) {
    const key = match[1].trim();
    let val = match[2].trim();
    if (val.includes(' #')) val = val.split(' #')[0].trim();
    env[key] = val;
  }
});

const DB_PATH = env.DATABASE_PATH || 'mission-control.db';
const MISSION_CONTROL_URL = env.MISSION_CONTROL_URL || 'http://localhost:3000';

console.log('Using DB:', DB_PATH);
const db = new Database(DB_PATH);

async function main() {
  // Find tasks that are 'assigned' or 'in_progress' but have NO active session in 'openclaw_sessions'
  const tasks = db.prepare(`
    SELECT t.id, t.title, t.status, t.assigned_agent_id
    FROM tasks t
    WHERE t.status IN ('assigned', 'in_progress')
    AND NOT EXISTS (
      SELECT 1 FROM openclaw_sessions s 
      WHERE s.task_id = t.id AND s.status = 'active'
    )
  `).all();

  console.log(`Found ${tasks.length} tasks needing repair (missing active session).`);

  for (const task of tasks) {
    console.log(`Repairing Task: [${task.status}] ${task.title} (${task.id})...`);
    
    try {
      // Call dispatch API
      const url = `${MISSION_CONTROL_URL}/api/tasks/${task.id}/dispatch`;
      console.log(`  Calling ${url}...`);
      
      const res = await fetch(url, { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        console.log('  Success:', JSON.stringify(data));
      } else {
        const text = await res.text();
        console.error('  Failed:', res.status, text);
      }
    } catch (err) {
      console.error('  Error calling dispatch:', err.message);
    }
  }
  
  if (tasks.length === 0) {
    // List some debug info
    const allSessions = db.prepare('SELECT * FROM openclaw_sessions').all();
    console.log(`Debug: Total sessions in DB: ${allSessions.length}`);
    const activeTasks = db.prepare("SELECT id, title, status FROM tasks WHERE status IN ('assigned', 'in_progress')").all();
    console.log('Debug: Active tasks:', JSON.stringify(activeTasks, null, 2));
  }
}

main().catch(console.error);
