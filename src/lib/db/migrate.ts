import { schema } from './schema';
import { getDb, closeDb } from './index';

async function migrate() {
  console.log('Applying database schema...');
  const db = getDb();
  db.exec(schema);
  console.log('Schema applied.');
  closeDb();
}

migrate().catch(err => {
  console.error('Migration error:', err);
  process.exit(1);
});
