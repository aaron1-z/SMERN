# Saarthi Task Automation & Job Processing Platform

## Tech Stack
- Frontend: React.js + TypeScript + Redux Toolkit + React Query + Vite
- Backend: Node.js + Express.js + TypeScript
- Database: PostgreSQL (via Prisma ORM)
- Queue: BullMQ (Redis-backed)
- Cache: Redis
- Auth: JWT (access + refresh token rotation) + Role-Based Access (Admin/User)
- DevOps: Docker + docker-compose

## Architecture
```
Browser (React SPA)
      |
      v
Express API  <--->  PostgreSQL (Prisma)
      |
      v
BullMQ Queue (Redis)
      |
      v
Worker process (separate Node process, polls queue, updates task status)
```
Tasks are created via the API, written to Postgres as PENDING, and pushed onto a
Redis-backed BullMQ queue. A separate worker process consumes jobs, flips status
to PROCESSING, does the work, then marks COMPLETED or FAILED (with retry via
BullMQ's built-in exponential backoff, plus a manual "Retry" button for tasks
that exhausted retries). Dashboard stats and hot reads are cached in Redis for
15s to reduce DB load.

## Folder Structure
```
saarthi-task-platform/
├── backend/
│   ├── prisma/            # schema.prisma, seed.ts, migrations
│   └── src/
│       ├── config/        # env, prisma client, redis client
│       ├── controllers/   # request handlers
│       ├── middleware/    # auth, error, validation, upload, rate limit
│       ├── queues/        # BullMQ queue + worker
│       ├── routes/
│       ├── services/      # business logic + repository pattern
│       └── utils/         # jwt, logger, apiResponse, zod schemas
├── frontend/
│   └── src/
│       ├── api/           # axios client with refresh-token interceptor
│       ├── app/           # redux store
│       ├── features/      # auth slice, tasks (react-query hooks)
│       ├── pages/         # Login, Register, Dashboard
│       └── components/
├── docker-compose.yml
└── postman_collection.json
```

## Prerequisites
- Node.js 20+
- Docker Desktop (recommended, easiest path) OR locally installed PostgreSQL 16 + Redis 7

---

## Option A — Run everything with Docker (recommended, least setup)

From the project root:
```powershell
docker compose up --build
```
This starts Postgres, Redis, backend API (port 4000), worker, and frontend (port 5173).
Migrations run automatically on backend startup.

Seed demo data (after containers are up):
```powershell
docker compose exec backend npm run prisma:seed
```

Open http://localhost:5173

Demo login: `user@saarthiai.com` / `User@123`
Demo admin: `admin@saarthiai.com` / `Admin@123`

---

## Option B — Run manually (no Docker)

### 1. Install PostgreSQL and Redis
- PostgreSQL: https://www.postgresql.org/download/windows/ (or `choco install postgresql`)
- Redis: easiest on Windows is via Docker (`docker run -d -p 6379:6379 redis:7-alpine`) or WSL, since native Redis for Windows is unofficial.
- Create a database: `createdb saarthi_tasks` (or use pgAdmin).

### 2. Backend
```powershell
cd backend
copy .env.example .env
# edit .env: set DATABASE_URL, REDIS_HOST/PORT, JWT secrets
npm install
npm run prisma:generate
npm run prisma:migrate
npm run prisma:seed
npm run dev
```
This starts the API on http://localhost:4000

### 3. Worker (separate terminal, required for tasks to actually process)
```powershell
cd backend
npm run worker
```

### 4. Frontend (separate terminal)
```powershell
cd frontend
copy .env.example .env
npm install
npm run dev
```
Open http://localhost:5173

---

## Environment Variables
See `backend/.env.example` and `frontend/.env.example`.

## API Documentation
Import `postman_collection.json` into Postman. Base URL: `http://localhost:4000/api`

Key endpoints:
- `POST /api/auth/register`, `/login`, `/refresh`, `/logout`
- `GET/POST /api/tasks`, `GET/PATCH/DELETE /api/tasks/:id`, `POST /api/tasks/:id/retry`
- `GET /api/tasks/dashboard/stats`
- `GET /api/users` (admin only)

## Assumptions Made
- Next.js was marked "preferred" not mandatory, so a Vite + React SPA was used to keep the frontend lean; the API layer is framework-agnostic so migrating to Next.js later is straightforward.
- MongoDB vs PostgreSQL: PostgreSQL (preferred option) was used with Prisma for typed migrations.
- File uploads are stored locally under `backend/uploads` (served statically); swappable for S3/Cloud storage.
- Simulated task execution (3s delay) stands in for real business logic in the worker — replace `processTask()` in `task.worker.ts` with actual work.

## Trade-offs
- WebSockets/Socket.IO real-time updates were intentionally skipped (marked bonus); the dashboard instead polls every 5s via React Query.
- CI/CD (GitHub Actions) and Jest test suites were skipped to prioritize core functionality within scope.
- No frontend UI library (Tailwind/MUI) was added to keep the bundle minimal — styling is inline for clarity; swap in Tailwind easily since Vite is already configured.

## Future Improvements
- Add Socket.IO for real-time status push instead of polling.
- Add Jest unit/integration tests and GitHub Actions CI.
- Add S3-compatible storage for uploads.
- Add per-queue priority lanes and dead-letter queue handling.
