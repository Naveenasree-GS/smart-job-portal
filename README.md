# JobPortal (demo)

This is a simple demo showing a static frontend + Express backend.

## Setup

From workspace root:

```powershell
cd server
npm install
npm start
```

The server will run on `http://localhost:3000` and also serves the frontend files.

## Pages
- `http://localhost:3000/` — Home (index.html)
- `http://localhost:3000/register.html` — Register
- `http://localhost:3000/login.html` — Login
- `http://localhost:3000/dashboard.html` — Dashboard

## Notes
- Data is persisted in SQLite at `server/db.sqlite` (seeded from `server/db.json` on first run).
- Passwords are hashed with `bcryptjs` and authentication uses JWT tokens.
	This demo is still not production-ready (use a secure secret, HTTPS, and proper admin controls).

If you want, I can add:
- password hashing + JWT auth,
- persist using SQLite,
- or add icons/animations to the frontend.
