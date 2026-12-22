-- One event owns many seats. A null booked_by means the seat is available.
CREATE TABLE IF NOT EXISTS events (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS seats (
  event_id INTEGER NOT NULL REFERENCES events(id),
  seat_number INTEGER NOT NULL,
  booked_by TEXT,
  PRIMARY KEY (event_id, seat_number)
);
