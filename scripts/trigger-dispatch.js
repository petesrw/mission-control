// Use built-in fetch (Node 18+)
const Database = require('better-sqlite3');
const path = require('path');

const DB_PATH = path.join(__dirname, '../mission-control.db');
const API_BASE_URL = process.env.MISSION_CONTROL_URL || 'http://localhost:3000';

const db = new Database(DB_PATH, { readonly: true });

async function main() {
  console.log('Checking for tasks ready to be dispatched...');
  
  // Find all tasks that are 'assigned'
  const tasks = db.prepare("SELECT id, title, assigned_agent_id FROM tasks WHERE status = 'assigned'").all();
  
  if (tasks.length === 0) {
    console.log('No assigned tasks found to dispatch.');
    return;
  }

  console.log(`Found ${tasks.length} assigned tasks. Triggering dispatch...`);

  for (const task of tasks) {
    if (!task.assigned_agent_id) {
      console.log(`Skipping task "${task.title}" (no agent assigned)`);
      continue;
    }

    console.log(`Dispatching task: ${task.title} (${task.id})...`);
    
    try {
      const response = await fetch(`${API_BASE_URL}/api/tasks/${task.id}/dispatch`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });

      if (response.ok) {
        console.log(`✅ Success: ${task.title}`);
      } else {
        const text = await response.text();
        console.error(`❌ Failed: ${task.title} - ${text}`);
      }
    } catch (err) {
      console.error(`❌ Error dispatching ${task.title}:`, err.message);
    }
    
    // Small delay to avoid hammering the API/Gateway
    await new Promise(r => setTimeout(r, 500));
  }
  
  console.log('Dispatch run complete.');
}

if (typeof fetch === 'undefined') {
    console.error('This script requires Node.js 18+ or node-fetch.');
    process.exit(1);
}

main().catch(console.error).finally(() => db.close());
