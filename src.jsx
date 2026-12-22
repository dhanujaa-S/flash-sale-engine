import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './style.css';

async function api(path, body) {
  const response = await fetch(`/api${path}`, body === undefined ? {} : {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  const data = await response.json();
  if (!response.ok) {
    const error = new Error(data.message || 'Request failed.');
    error.status = response.status;
    throw error;
  }
  return data;
}

function App() {
  const [seats, setSeats] = useState([]);
  const [selected, setSelected] = useState(null);
  const [name, setName] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);

  async function refresh() {
    setSeats(await api('/seats'));
  }

  useEffect(() => {
    refresh().catch(() => setMessage('Cannot load seats. Check the server and seed the database.'));
  }, []);

  async function book(event) {
    event.preventDefault();
    setBusy(true);
    try {
      const data = await api('/book', { seatNumber: selected, name });
      setMessage(data.message);
      setSelected(null);
      setName('');
    } catch (error) {
      setMessage(error.message);
    } finally {
      await refresh().catch(() => setMessage('Could not refresh seats.'));
      setBusy(false);
    }
  }

  async function simulate() {
    const seat = seats.find(item => !item.booked);
    if (!seat) return setMessage('No available seats. Reset to try again.');
    setBusy(true);
    setResult(null);
    setMessage(`Sending 100 requests for seat ${seat.seat_number}…`);
    try {
      // All requests compete for the same seat. Count actual responses.
      const responses = await Promise.allSettled(Array.from({ length: 100 }, (_, i) =>
        api('/book', { seatNumber: seat.seat_number, name: `Simulated user ${i + 1}` })));
      const success = responses.filter(item => item.status === 'fulfilled').length;
      const conflicts = responses.filter(item => item.status === 'rejected' && item.reason.status === 409).length;
      setResult({ seat: seat.seat_number, success, failure: 100 - success, errors: 100 - success - conflicts });
      setMessage('Simulation finished.');
      setSelected(null);
    } finally {
      await refresh().catch(() => setMessage('Could not refresh seats.'));
      setBusy(false);
    }
  }

  async function reset() {
    setBusy(true);
    try {
      const data = await api('/reset', {});
      setMessage(data.message);
      setSelected(null);
      setName('');
      setResult(null);
      await refresh();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  }

  const available = seats.filter(seat => !seat.booked).length;
  return (
    <main>
      <header>
        <p className="eyebrow">LIVE BOOKING DEMO</p>
        <h1>Flash Sale Seat Booking</h1>
        <p>Flash Sale Concert · Choose a green seat to book it.</p>
      </header>
      <section className="panel">
        <div className="heading">
          <h2>Seat map</h2>
          <span>{available} of {seats.length} available</span>
        </div>
        <div className="legend"><span><i className="green" /> Available</span><span><i className="red" /> Booked</span></div>
        <div className="stage">STAGE</div>
        <div className="grid">
          {seats.map(seat => <button key={seat.seat_number}
            className={`seat ${seat.booked ? 'booked' : ''} ${selected === seat.seat_number ? 'selected' : ''}`}
            disabled={busy || seat.booked} aria-label={`Seat ${seat.seat_number}, ${seat.booked ? 'booked' : 'available'}`}
            onClick={() => { setSelected(seat.seat_number); setMessage(''); }}>
            {seat.seat_number}
          </button>)}
        </div>
        {selected !== null && <form onSubmit={book}>
          <label htmlFor="name">Book seat {selected} · Your name</label>
          <div className="form-row">
            <input id="name" value={name} onChange={event => setName(event.target.value)} maxLength={100} required />
            <button disabled={busy || !name.trim()}>Book seat</button>
          </div>
        </form>}
        <div className="actions">
          <button onClick={simulate} disabled={busy || !available}>Simulate 100 users</button>
          <button className="secondary" onClick={reset} disabled={busy}>Reset</button>
        </div>
        <p role="status">{message}</p>
        {result && <div className="result">Seat {result.seat} · {result.success} success · {result.failure} failures
          {result.errors > 0 && ` (${result.errors} unexpected errors)`}</div>}
      </section>
    </main>
  );
}

createRoot(document.getElementById('root')).render(<App />);
