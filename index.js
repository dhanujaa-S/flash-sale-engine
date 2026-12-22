import express from 'express';
import { pool } from './db.js';

const app = express();
app.use(express.json());

app.get('/seats', async (_req, res) => {
  try {
    const result = await pool.query('SELECT seat_number, booked_by IS NOT NULL AS booked FROM seats WHERE event_id = 1 ORDER BY seat_number');
    res.json(result.rows);
  } catch {
    res.status(500).json({ message: 'Could not load seats. Check the database and seed it first.' });
  }
});

app.post('/book', async (req, res) => {
  const { seatNumber, name } = req.body ?? {};
  if (!Number.isInteger(seatNumber) || seatNumber < 1 || seatNumber > 50 ||
      typeof name !== 'string' || !name.trim() || name.trim().length > 100) {
    return res.status(400).json({ message: 'Choose a seat and enter a name (up to 100 characters).' });
  }

  let client;
  try {
    client = await pool.connect();
    await client.query('BEGIN');
    // Lock this row until commit or rollback. Other bookings for this seat wait.
    const result = await client.query(
      'SELECT booked_by FROM seats WHERE event_id = 1 AND seat_number = $1 FOR UPDATE', [seatNumber]);
    if (!result.rows.length) {
      await client.query('ROLLBACK');
      return res.status(404).json({ message: 'Seat not found. Run the seed script first.' });
    }
    if (result.rows[0].booked_by !== null) {
      await client.query('ROLLBACK');
      return res.status(409).json({ message: 'This seat is already booked.' });
    }
    await client.query('UPDATE seats SET booked_by = $1 WHERE event_id = 1 AND seat_number = $2', [name.trim(), seatNumber]);
    await client.query('COMMIT');
    res.status(201).json({ message: `Seat ${seatNumber} booked successfully.` });
  } catch {
    if (client) await client.query('ROLLBACK').catch(() => {});
    res.status(500).json({ message: 'Booking failed. Please try again.' });
  } finally {
    client?.release();
  }
});

// Reset is for the demo and clears every booking for this event.
app.post('/reset', async (_req, res) => {
  try {
    await pool.query('UPDATE seats SET booked_by = NULL WHERE event_id = 1');
    res.json({ message: 'All seats have been reset.' });
  } catch {
    res.status(500).json({ message: 'Could not reset seats.' });
  }
});

const port = process.env.PORT || 3001;
app.listen(port, () => console.log(`Booking API listening on port ${port}`));
