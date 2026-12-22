import { readFile } from 'node:fs/promises';
import { pool } from './db.js';

const client = await pool.connect().catch(() => {
  console.error('Could not connect to PostgreSQL. Check your server/.env settings.');
  return null;
});

if (client) {
  try {
    await client.query('BEGIN');
    await client.query(await readFile(new URL('./schema.sql', import.meta.url), 'utf8'));
    await client.query("INSERT INTO events (id, name) VALUES (1, 'Flash Sale Concert') ON CONFLICT (id) DO NOTHING");
    // generate_series creates seats 1 through 50. Existing bookings stay intact.
    await client.query(`INSERT INTO seats (event_id, seat_number)
      SELECT 1, number FROM generate_series(1, 50) AS number
      ON CONFLICT (event_id, seat_number) DO NOTHING`);
    await client.query('COMMIT');
    console.log('Event and 50 seats are ready.');
  } catch {
    await client.query('ROLLBACK');
    console.error('Seeding failed. Check database access and schema permissions.');
    process.exitCode = 1;
  } finally {
    client.release();
  }
} else {
  process.exitCode = 1;
}
await pool.end();
