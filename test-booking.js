import assert from 'node:assert/strict';
import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';

dotenv.config({ path: fileURLToPath(new URL('./.env', import.meta.url)) });

// This integration test clears all bookings for the demo event.
const base = `http://localhost:${process.env.PORT || 3001}`;
async function post(path, body = {}) {
  return fetch(`${base}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
}

await assert.equal((await post('/reset')).status, 200);
try {
  const seats = await (await fetch(`${base}/seats`)).json();
  assert.equal(seats.length, 50);
  assert.ok(seats.every(seat => !seat.booked));

  const responses = await Promise.all(Array.from({ length: 100 }, (_, i) =>
    post('/book', { seatNumber: 1, name: `User ${i + 1}` })));
  const success = responses.filter(response => response.status === 201).length;
  const conflicts = responses.filter(response => response.status === 409).length;
  console.log(`${success} success, ${conflicts} already booked`);
  assert.equal(success, 1);
  assert.equal(conflicts, 99);
  const updated = await (await fetch(`${base}/seats`)).json();
  assert.equal(updated.filter(seat => seat.booked).length, 1);
} finally {
  await post('/reset');
}
