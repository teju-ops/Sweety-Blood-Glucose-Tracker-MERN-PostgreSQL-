# Sweety - Blood Glucose Tracker

A full-stack web application where users can log up to 4 blood glucose readings per day and view Daily, Month-to-Date, and Monthly reports with interactive trend charts.

## Tech Stack
- **Frontend:** React, Vite, Recharts, Lucide Icons
- **Backend:** Node.js, Express, JWT, bcrypt
- **Database:** PostgreSQL

## Prerequisites
- Node.js 18+
- PostgreSQL 14+ (recommended: PostgreSQL 17)

## Installation

Clone the repository and install dependencies for both backend and frontend:

```bash
git clone https://github.com/teju-ops/Sweety-Blood-Glucose-Tracker-MERN-PostgreSQL-.git
cd Sweety-Blood-Glucose-Tracker-MERN-PostgreSQL-

cd backend
npm install

cd ../frontend
npm install
```

## Environment Variables

Copy the example environment files and update them with your local values:

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

### `backend/.env`
- `PORT` - Port for the Express API server (default: `5000`)
- `DATABASE_URL` - PostgreSQL connection string for `sweety_db`
- `TEST_DATABASE_URL` - PostgreSQL connection string for `sweety_test_db`
- `JWT_SECRET` - Secret key used to sign JWT auth tokens

### `frontend/.env`
- `VITE_API_URL` - Backend API base URL (default: `/api`, proxied to `http://localhost:5000` by Vite)

## Database Setup

Option A - Using the setup script (recommended after PostgreSQL is running and `backend/.env` is configured):

```bash
cd backend
npm run init-db
```

Option B - Manually with `psql`:

```sql
CREATE DATABASE sweety_db;
CREATE DATABASE sweety_test_db;
```

```bash
psql -U postgres -d sweety_db -f backend/db/schema.sql
psql -U postgres -d sweety_test_db -f backend/db/schema.sql
```

## Seed Demo Data

Run the seed script to create a demo user with 29 sample readings across November and December 2026 (safe to re-run):

```bash
cd backend
npm run seed
```

Demo account credentials:
- **Email:** `maya@example.com`
- **Password:** `password123`

## Running the App

Start the backend server (from `backend/`):

```bash
npm run dev
```

Runs at `http://localhost:5000` (health check at `http://localhost:5000/api/health`).

Start the frontend dev server in a second terminal (from `frontend/`):

```bash
npm run dev
```

Open `http://localhost:5173`. Vite proxies `/api` requests to `http://localhost:5000`.

## Running Tests

Backend API tests (Jest + Supertest, uses `TEST_DATABASE_URL`):

```bash
cd backend
npm test
```

Frontend component tests (Vitest + React Testing Library):

```bash
cd frontend
npm test
```

## Features
- User registration and login with bcrypt password hashing and JWT authentication.
- Smart auth flow: prompts unregistered emails to sign up and existing emails to log in while keeping the typed email filled.
- Add, view, edit, and delete readings across 4 daily slots (`Morning (fasting)`, `After breakfast`, `After lunch`, `After dinner`).
- Client- and server-side validation:
  - Glucose value required (whole number between `40` and `600` mg/dl)
  - One reading per time slot per day
  - Maximum 4 readings per day
  - Date cannot be in the future
- Per-user data isolation (users can only view, edit, or delete their own readings).
- Pagination on the Readings page (`GET /api/readings?page=1&limit=20`).
- Daily, Month-to-Date, and Previous Month reports with highest, lowest, average (1 decimal), and count.
- Interactive Recharts trend line chart with Month-to-Date and Previous Month toggles.

## Notes

### Assumptions
- Each patient logs readings in `mg/dl` as whole numbers between `40` and `600`.
- Dates are evaluated as local `YYYY-MM-DD` strings so day boundaries stay consistent across time zones.
- Maximum of 4 readings per day, one per fixed time slot (`Morning (fasting)`, `After breakfast`, `After lunch`, `After dinner`).
- Each user account has private readings isolated by `user_id` on every query.
- Password reset and social sign-in are intentionally omitted in this local version so every button works end-to-end.

### What I'd Improve With More Time
- Add a forgot/reset password flow via email and optional refresh tokens for longer sessions.
- Support CSV/PDF export on the Reports page so patients can share summaries with their doctor.
- Add date-range filtering, search, and notes/tags (e.g., meal or medication context) on readings.
- Add support for switching glucose units between `mg/dl` and `mmol/L`.
- Add Docker Compose (`postgres` + `backend` + `frontend`) for one-command local setup and CI tests on GitHub Actions.
- Deploy live using Neon/Supabase (PostgreSQL), Render (backend), and Vercel (frontend).
