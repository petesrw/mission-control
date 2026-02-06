// mc-bot: automation worker that auto-assigns unassigned tasks to itself
// Behavior:
// - Ensures an agent record named 'mc-bot' exists (creates it if missing)
// - Periodically (every 15s) finds tasks WHERE assigned_agent_id IS NULL and assigns them to mc-bot
// - Logs actions to console and to task_activities table

const path = require('path');
const Database = require('better-sqlite3');
const { v4: uuidv4 } = require('uuid');

const DB_PATH = path.join(__dirname, '..', 'mission-control.db');
const POLL_MS = 15000;
const AGENT_NAME = 'mc-bot';

function getDb() {
  return new Database(DB_PATH, { readonly: false });
}

function ensureAgent(db) {
  const row = db.prepare('SELECT id FROM agents WHERE name = ?').get(AGENT_NAME);
  if (row && row.id) return row.id;

  const id = uuidv4();
  const now = new Date().toISOString();
  db.prepare(`INSERT INTO agents (id, name, role, description, avatar_emoji, status, is_master, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`)
    .run(id, AGENT_NAME, 'automation', 'Automated task assigner', '🤖', 'working', 0, now, now);
  console.log(`[mc-bot] created agent record: ${id}`);
  return id;
}

function logActivity(db, taskId, agentId, message) {
  db.prepare(`INSERT INTO task_activities (id, task_id, agent_id, activity_type, message, metadata, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)`)
    .run(uuidv4(), taskId, agentId, 'auto_assign', message, null, new Date().toISOString());
}

async function loop() {
  console.log('[mc-bot] starting auto-assign worker');
  const db = getDb();
  const agentId = ensureAgent(db);

  while (true) {
    try {
      const rows = db.prepare(`SELECT id, title FROM tasks WHERE assigned_agent_id IS NULL LIMIT 10`).all();
      if (rows.length) console.log(`[mc-bot] found ${rows.length} unassigned tasks`);
      for (const row of rows) {
        db.prepare(`UPDATE tasks SET assigned_agent_id = ?, status = 'assigned', updated_at = ? WHERE id = ?`).run(agentId, new Date().toISOString(), row.id);
        logActivity(db, row.id, agentId, `mc-bot auto-assigned task: ${row.title}`);
        console.log(`[mc-bot] assigned task ${row.id} (${row.title}) to ${AGENT_NAME}`);
      }
    } catch (err) {
      console.error('[mc-bot] error during loop:', err);
    }
    await new Promise(r => setTimeout(r, POLL_MS));
  }
}

loop().catch(err => {
  console.error('[mc-bot] fatal error', err);
  process.exit(1);
});
