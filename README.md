# Flash Sale Seat Booking

A small React, Express and PostgreSQL demo. One concert has 50 seats. Book a seat by name, or send 100 requests for the same available seat to see how a database transaction handles competing bookings.

## Requirements

- Node.js 20 or newer and npm
- PostgreSQL running locally or on a server you can access

## Run locally

1. Create an empty PostgreSQL database, for example `flash_sale`, using pgAdmin or the `createdb` command.
2. Copy `server/.env.example` to `server/.env`. Set `DATABASE_URL` to your database connection string. Keep this file private. The example also sets the API port to `3001`.
3. From the project root, install dependencies and seed the database.

   ```sh
   npm install --prefix server
   npm install --prefix client
   npm run seed --prefix server
   ```

4. Start the API in one terminal.

   ```sh
   npm run dev --prefix server
   ```

5. Start the client in a second terminal.

   ```sh
   npm run dev --prefix client
   ```

6. Open the local address printed by Vite, usually `http://localhost:5173`. If you change `PORT`, update the proxy target in `client/vite.config.js` to match.

The seed script creates the tables and adds the event and seats. Running it again keeps existing bookings.

## Try the demo

Green seats are available and red seats are booked. Select a green seat, enter a name and click **Book seat**. **Simulate 100 users** sends 100 booking requests for the first available seat and displays the results. **Reset** clears all bookings for the event.

## Test

With the API running and the database seeded, run the integration test from the project root.

```sh
npm test --prefix server
npm run build --prefix client
```

The test clears all bookings before and after the test. It checks for 50 seats, sends 100 requests for seat 1, and expects 1 success and 99 already-booked responses. Use a demo database because reset clears its event bookings.

## How booking works

1. The server starts a transaction and selects the requested seat using `SELECT ... FOR UPDATE`.
2. PostgreSQL locks that seat row. Other requests for the same seat wait for the lock.
3. If the seat is available, the server saves the name and commits. PostgreSQL releases the lock.
4. The next waiting request sees the saved name and receives a `409` response saying the seat is already booked.

The server uses the `pg` library directly. No login, payment, ORM, Redis or Docker is needed.
