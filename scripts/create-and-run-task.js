const Database = require('better-sqlite3');
const { v4 } = require('uuid');
const path = require('path');
const { sendRequest } = require('./openclaw-dispatch');
const { verify } = require('./verify-task');

const DB_PATH = process.env.DATABASE_PATH || path.join(process.cwd(), 'mission-control.db');
const db = new Database(DB_PATH);

async function createTask({ title, description, workspace = 'default', creatorAgentName = 'Charlie', successChecks = ['build','test','http'], previewUrl }){
  const now = new Date().toISOString();
  const taskId = v4();
  const creator = db.prepare('SELECT id FROM agents WHERE name = ?').get(creatorAgentName);
  const creatorId = creator ? creator.id : null;

  db.prepare(`INSERT INTO tasks (id, title, description, status, priority, created_by_agent_id, business_id, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?)`).run(
    taskId, title, description || '', 'assigned', 'normal', creatorId, workspace, now, now
  );

  // Post event
  db.prepare(`INSERT INTO events (id,type,agent_id,message,created_at) VALUES (?,?,?,?,?)`).run(v4(), 'system', null, `Task created: ${title}`, now);

  // Choose agent (Developer) by default
  const agent = db.prepare("SELECT id FROM agents WHERE role = 'Developer' LIMIT 1").get();
  const agentId = agent ? agent.id : null;
  if(agentId){
    db.prepare(`UPDATE tasks SET assigned_agent_id = ? WHERE id = ?`).run(agentId, taskId);
    db.prepare(`INSERT INTO events (id,type,agent_id,message,created_at) VALUES (?,?,?,?,?)`).run(v4(), 'assignment', agentId, `Assigned to agent id ${agentId}`, now);
  }

  // Dispatch to OpenClaw: send a simple sessions_spawn-like request
  const payload = {
    kind: 'sessions_spawn',
    taskId,
    title,
    description,
    agentRole: agent ? 'Developer' : 'autonomous',
    successChecks,
    previewUrl,
    timeoutSeconds: 60*30
  };

  // Note: sendRequest expects OpenClaw to understand this custom payload. Adjust if using a specific gateway API.
  let runResult = null;
  try{
    runResult = await sendRequest(payload);
    db.prepare(`INSERT INTO events (id,type,agent_id,message,created_at) VALUES (?,?,?,?,?)`).run(v4(), 'dispatch', null, `Dispatched to OpenClaw: ${JSON.stringify(runResult)}`, new Date().toISOString());
  }catch(err){
    db.prepare(`INSERT INTO events (id,type,agent_id,message,created_at) VALUES (?,?,?,?,?)`).run(v4(), 'dispatch_failed', null, `Dispatch failed: ${err.message}`, new Date().toISOString());
  }

  // Polling/verification - placeholder: in real setup, listen to events from OpenClaw or check runResult
  const verification = await verify({ workdir: process.cwd(), checks: successChecks, previewUrl });

  // Update status based on verification
  const allOk = Object.values(verification).every(r => r && r.ok);
  const finalStatus = allOk ? 'done' : 'in_progress';
  db.prepare('UPDATE tasks SET status = ?, updated_at = ? WHERE id = ?').run(finalStatus, new Date().toISOString(), taskId);

  db.prepare(`INSERT INTO events (id,type,agent_id,message,created_at) VALUES (?,?,?,?,?)`).run(v4(), 'verification', null, `Verification: ${JSON.stringify(verification)}`, new Date().toISOString());

  return { taskId, runResult, verification };
}

module.exports = { createTask };

if (require.main === module){
  const title = process.argv[2] || 'Auto Task Example';
  const description = process.argv[3] || 'Auto-created task';
  createTask({ title, description }).then(res => {
    console.log('Done:', res);
    process.exit(0);
  }).catch(err => { console.error('Error:', err); process.exit(1); });
}
