# Degree Progress Tracker

Full-stack degree progress tracker with a Vite + React + TypeScript frontend and a Node.js + TypeScript API backed by MongoDB Atlas.

## Requirements

- Node.js 18 or newer
- npm
- A MongoDB Atlas database named `degree_progress`

## Configure the API

Create or update `backend/.env` with:

```env
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>/<database>
MONGODB_DB=degree_progress
JWT_SECRET_KEY=<long-random-secret>
JWT_ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=5
PORT=8000
FRONTEND_ORIGINS=http://localhost:5173
FRONTEND_BASE_URL=http://localhost:5173
SMTP_HOST=smtp.example.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=<smtp-username>
SMTP_PASSWORD=<smtp-password>
SMTP_FROM="Degree Progress Tracker <noreply@example.com>"
```

Keep the Atlas URI, JWT secret, and SMTP credentials private and out of source control. The API reads existing users from the `users` collection and verifies bcrypt password hashes. It supports the existing hash field names `hashed_password`, `hashedPassword`, `password_hash`, `passwordHash`, or `password`.

Install dependencies and start the API from `backend/`:

```powershell
npm install
npm run dev
```

The API listens on `http://127.0.0.1:8000`.

## Seed the sample degree data

The original sample Computer Science Major, Business Minor, course requirements, and completed courses are now insertable MongoDB records. Run this once from `backend/` to upsert the sample data and link it to the existing user:

```powershell
npm run seed:mock
```

The seed command selects the existing user automatically when exactly one user is present. If there are multiple users, set `SEED_USER_EMAIL` in `backend/.env` to select the intended account before running it. Seeding is explicit and idempotent; starting the API does not seed or overwrite sample data.

Records are written to `courses`, `degree_programs`, `degree_requirements`, and `student_completed_courses`. The selected user's `degree_program_ids` field links that account to the two programs. New reset records in `password_reset_tokens` store only SHA-256 hashes of one-time tokens. Reset links expire after 30 minutes, and requesting a new link invalidates prior active links for that user.

## Configure and start the frontend

Optionally create `frontend/.env`:

```env
VITE_API_BASE_URL=http://127.0.0.1:8000
```

Then from `frontend/`:

```powershell
npm install
npm run dev
```

Open the Vite URL printed in the terminal (normally `http://localhost:5173`).

## API

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `POST` | `/auth/register` | Register a user |
| `POST` | `/auth/login` | Sign in and receive a bearer token |
| `POST` | `/auth/forgot-password` | Email a one-time reset link |
| `POST` | `/auth/reset-password` | Set a new password with a valid reset token |
| `GET` | `/auth/me` | Return the authenticated user |
| `GET` | `/progress` | Return that user's major and minor progress |
| `GET` | `/health` | API health status |

The dashboard's progress endpoint requires the bearer token returned by login. Password reset requires valid SMTP settings; reset requests are rate-limited and return a generic response to avoid revealing whether an email belongs to an account.

## PostgreSQL

The application backend no longer uses PostgreSQL, SQLAlchemy, or `DATABASE_URL`; authentication and degree progress use MongoDB Atlas. This code migration does not connect to, empty, or delete an external PostgreSQL database.
