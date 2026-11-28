// backend/config/db.js
import pg from 'pg';
import { env } from './env.js';

const { Pool } = pg;

export const pool = env.DATABASE_URL
  ? new Pool({
      connectionString: env.DATABASE_URL,
      ssl: env.DATABASE_URL.includes('sslmode=') ? { rejectUnauthorized: false } : undefined
    })
  : null;

export async function connectDB() {
  if (!pool) {
    console.warn('[Database Warning] DATABASE_URL is not configured');
    if (env.NODE_ENV === 'production') process.exit(1);
    return false;
  }

  try {
    const client = await pool.connect();
    await client.query('SELECT 1');
    client.release();
    console.log('[Database] Neon PostgreSQL connected');
    return true;
  } catch (err) {
    console.warn(`[Database Warning] Could not connect to Neon PostgreSQL: ${err.message}`);
    if (env.NODE_ENV === 'production') process.exit(1);
    return false;
  }
}

export async function isDbConnected() {
  if (!pool) return false;
  try {
    await pool.query('SELECT 1');
    return true;
  } catch {
    return false;
  }
}
