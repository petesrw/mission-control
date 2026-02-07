const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');
const { v4: uuidv4 } = require('uuid');

// Configuration
const TASKS_FILE = path.join(__dirname, '../tasks/openclaw-microtools-tasks.json');
const DB_PATH = path.join(__dirname, '../mission-control.db');
const DEVELOPER_AGENT_ID = '216dad82-9045-4f7c-afa5-22a594be112a'; // From DB inspection

// Connect to DB
const db = new Database(DB_PATH);

// Read Tasks
const data = JSON.parse(fs.readFileSync(TASKS_FILE, 'utf8'));
const tasks = data.tasks;

console.log(`Found ${tasks.length} tasks in JSON file.`);

// Statements
const checkStmt = db.prepare('SELECT id FROM tasks WHERE title = ?');
const insertStmt = db.prepare(`
  INSERT INTO tasks (
    id, title, description, status, priority, 
    assigned_agent_id, workspace_id, business_id, 
    created_at, updated_at
  ) VALUES (
    ?, ?, ?, ?, ?, 
    ?, ?, ?, 
    ?, ?
  )
`);

const eventStmt = db.prepare(`
  INSERT INTO events (id, type, agent_id, task_id, message, created_at)
  VALUES (?, ?, ?, ?, ?, ?)
`);

let importedCount = 0;
let skippedCount = 0;

db.transaction(() => {
  for (const task of tasks) {
    // Skip if already exists
    const existing = checkStmt.get(task.title);
    if (existing) {
      console.log(`Skipping existing task: ${task.title}`);
      skippedCount++;
      continue;
    }

    const taskId = uuidv4();
    const now = new Date().toISOString();
    
    // Map status
    // JSON: "in-progress" -> DB: "assigned" (so we can dispatch it properly)
    let status = 'assigned'; 

    // Map priority
    // DB constraint: 'low', 'normal', 'high', 'urgent'
    let priority = task.priority || 'normal';
    if (priority === 'medium') priority = 'normal';

    // Construct description from subtasks
    let description = '';
    if (task.subtasks && task.subtasks.length > 0) {
      description += 'Subtasks:\n';
      task.subtasks.forEach(st => {
        description += `- [${st.status === 'done' ? 'x' : ' '}] ${st.title} (${st.estimateHours}h)\n`;
      });
    }

    insertStmt.run(
      taskId,
      task.title,
      description,
      status, 
      priority,
      DEVELOPER_AGENT_ID,
      'default',
      'default',
      now,
      now
    );

    // Log event
    eventStmt.run(
      uuidv4(),
      'task_created_bulk',
      null, // created_by
      taskId,
      `Imported task: ${task.title}`,
      now
    );

    importedCount++;
    console.log(`Imported: ${task.title}`);
  }
})();

console.log('-----------------------------------');
console.log(`Import complete.`);
console.log(`Imported: ${importedCount}`);
console.log(`Skipped: ${skippedCount}`);
db.close();
