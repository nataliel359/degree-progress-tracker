# Frontend

The frontend uses React, TypeScript, and Vite.

## Setup

Optionally create `.env` in this directory:

```env
VITE_API_BASE_URL=http://127.0.0.1:8000
```

Install dependencies and run the development server:

```powershell
npm install
npm run dev
```

The Vite development server normally runs at `http://localhost:5173`.

Build the static production assets with:

```powershell
npm run build
```

The frontend expects the Node API to provide `/auth/login`, `/auth/me`, `/auth/forgot-password`, `/auth/reset-password`, and the authenticated `/progress` endpoint.
