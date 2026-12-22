import dotenv from 'dotenv';
import pg from 'pg';
import { fileURLToPath } from 'node:url';

// Read the file beside this module, even when started from another directory.
dotenv.config({ path: fileURLToPath(new URL('./.env', import.meta.url)) });
if (!process.env.DATABASE_URL) {
  throw new Error('Set DATABASE_URL in server/.env before starting.');
}

// A pool reuses database connections across requests.
export const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
