# Queuebee API

Production-ready NestJS REST API for an appointment reservation system, used by a Next.js web frontend and Flutter mobile app.

## Stack

- **Framework:** NestJS (TypeScript)
- **Database:** PostgreSQL
- **ORM:** Prisma
- **Auth:** JWT access tokens only (configurable expiry, default 7 days)
- **Roles:** USER, ADMIN
- **API Docs:** Swagger at `/docs`
- **Validation:** class-validator + class-transformer
- **Security:** Helmet, CORS, rate limiting, bcrypt

## Quick start

### Option A: Run with Docker (recommended)

Prerequisites: Docker and Docker Compose.

```bash
docker compose up -d
```

- **DB:** PostgreSQL on `localhost:5433` (postgres/postgres, database `queuebee`).
- **API:** `http://localhost:3001/api/v1`, Swagger: **http://localhost:3001/docs** (port 3001 to avoid conflict with other apps).

Migrations run on API startup. To seed the database (admin + sample data), run **locally** (with DB in Docker):

```bash
# Ensure .env has: DATABASE_URL="postgresql://postgres:postgres@127.0.0.1:5433/queuebee?schema=public"
npm run prisma:seed
```

Then use **http://localhost:3001/docs** to test the API (e.g. register, login, then Authorize with the token).

### Option B: Run locally

**Prerequisites:** Node.js 18+, PostgreSQL, npm or yarn.

1. **Start DB (Docker):** `docker compose up -d db` then use in `.env`:
   - `DATABASE_URL="postgresql://postgres:postgres@127.0.0.1:5433/queuebee?schema=public"`

2. **Install and env:**
   ```bash
   npm install
   cp .env.example .env   # set DATABASE_URL, JWT_SECRET
   ```

3. **Database:** `npm run prisma:generate` then `npm run prisma:migrate` then `npm run prisma:seed`.

4. **Run:** `npm run start:dev` → API: `http://localhost:3000/api/v1`, Swagger: `http://localhost:3000/docs`.

**Production:** `npm run build`, `npm run prisma:migrate:prod`, `npm run start:prod`.

## Commands

| Command | Description |
|--------|-------------|
| `npm run start:dev` | Start in watch mode |
| `npm run build` | Build for production |
| `npm run start:prod` | Run production build |
| `npm run prisma:generate` | Generate Prisma client |
| `npm run prisma:migrate` | Run migrations (dev) |
| `npm run prisma:migrate:prod` | Run migrations (prod) |
| `npm run prisma:seed` | Seed admin + sample data |
| `npm run prisma:studio` | Open Prisma Studio |
| `npm run test` | Run tests |

## Seed data

After `npm run prisma:seed`:

- **Admin:** `admin@queuebee.com` / `Admin123!`
- **User:** `user@queuebee.com` / `User123!`
- Sample services (e.g. Haircut, Massage) and one location with business hours.

## API overview

All endpoints are under **`/api/v1`**. Success: `{ "success": true, "data": ..., "meta": { "timestamp", "path" } }`. Errors: `{ "success": false, "error": { "statusCode", "message", "errorCode", "details?" }, "meta": { "timestamp", "path" } }`. See **INTEGRATION.md** for the full contract.

### Auth (public)

- `POST /api/v1/auth/register` – body: `{ email, password, fullName, phone? }` → `{ token, user }`
- `POST /api/v1/auth/signup` – same as register
- `POST /api/v1/auth/login` – body: `{ email, password }` → `{ token, user }`

### Users (JWT)

- `GET /api/v1/me` – current user
- `PATCH /api/v1/me` – update `{ fullName, phone? }`

### Services (public)

- `GET /api/v1/services` – list active services (query: `page`, `limit`, `search`)

### Locations (public)

- `GET /api/v1/locations` – list active locations

### Availability (public)

- `GET /api/v1/availability?locationId=...&serviceId=...&date=YYYY-MM-DD` – available start times (ISO) for that date

### Appointments (JWT)

- `POST /api/v1/appointments` – body: `{ serviceId, locationId, startAt }` → PENDING
- `GET /api/v1/appointments` – my appointments (query: `status`, `from`, `to`, `page`, `limit`)
- `GET /api/v1/appointments/:id` – details (own or admin)
- `PATCH /api/v1/appointments/:id/cancel` – body: `{ reason? }`
- `PATCH /api/v1/appointments/:id/reschedule` – body: `{ startAt }`

### Admin (JWT + role ADMIN)

- **Services:** `POST /api/v1/admin/services`, `PATCH /api/v1/admin/services/:id`, `DELETE /api/v1/admin/services/:id`
- **Locations:** `POST /api/v1/admin/locations`, `PATCH /api/v1/admin/locations/:id`, `DELETE /api/v1/admin/locations/:id`
- **Business hours:** `GET /api/v1/admin/locations/:locationId/hours`, `PUT /api/v1/admin/locations/:locationId/hours` (body: `{ hours: [{ dayOfWeek, startTime, endTime, isClosed }] }`)
- **Time off:** `POST /api/v1/admin/locations/:locationId/timeoff`, `GET /api/v1/admin/locations/:locationId/timeoff?from=&to=`, `DELETE /api/v1/admin/timeoff/:id`
- **Appointments:** `GET /api/v1/admin/appointments` (filters: `status`, `from`, `to`, `locationId`, `serviceId`, `userId`, `page`, `limit`), `PATCH /api/v1/admin/appointments/:id/confirm`, `.../complete`, `.../no-show`

Use the Bearer token from login/register in the `Authorization` header for protected routes.

## Flutter and mobile base URLs

When integrating the API from a Flutter (or other mobile) app:

- **Android emulator:** Use `http://10.0.2.2:PORT` (e.g. `http://10.0.2.2:3000`) to reach the host machine’s `localhost`.
- **iOS simulator:** Can use `http://localhost:PORT` (e.g. `http://localhost:3000`).
- **Real device (same LAN):** Use your machine’s LAN IP and port (e.g. `http://192.168.1.97:3000`). Ensure `CORS_ORIGINS` in `.env` includes that origin or `*` for dev.

API base URL is then `{base}/api/v1` (e.g. `http://10.0.2.2:3000/api/v1`). See **INTEGRATION.md** for full integration details.

## Assumptions

- Business hours `startTime`/`endTime` are stored and interpreted in **UTC** for the given date. For true timezone support (e.g. Europe/Bucharest), consider converting local times in the location’s timezone to UTC when computing slots.
- Soft delete: services and locations use `isActive: false` on “delete”.
- Availability slot step is configurable via `SLOT_STEP_MINUTES` (default 15). Conflict buffer is `BUFFER_MINUTES` (default 0).

## Tests

```bash
npm run test
```

Includes unit-style tests for availability overlap logic (see `src/availability/availability.service.spec.ts`).
