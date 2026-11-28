import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { pool } from '../config/db.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const migrationPath = path.join(here, '..', 'migrations', '001_neon_schema.sql');

if (!pool) {
  console.error('DATABASE_URL is not configured');
  process.exit(1);
}

try {
  const sql = fs.readFileSync(migrationPath, 'utf8');
  await pool.query(sql);
  console.log('Neon schema migration completed');
} catch (err) {
  console.error(`Neon migration failed: ${err.message}`);
  process.exitCode = 1;
} finally {
  await pool.end();
}
