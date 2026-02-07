const Database = require('better-sqlite3');
try {
  const db = new Database('mission-control.db', { readonly: true });
  const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name").all().map(r => r.name);
  console.log('Tables:', tables);
  console.log('PRAGMA foreign_keys:', db.pragma('foreign_keys'));
  console.log('Agents count:', db.prepare('SELECT COUNT(*) as c FROM agents').get().c);
  console.log('Tasks count:', db.prepare('SELECT COUNT(*) as c FROM tasks').get().c);
  console.log('Migrations table exists:', !!db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='_migrations'").get());
  db.close();
} catch (err) {
  console.error('Inspect error:', err && err.message ? err.message : err);
  process.exit(1);
}
