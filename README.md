# Fayma — integrated app (React + FastAPI)

```
fayma/
  backend/   FastAPI (forecast, chatbot, auth proxy to Supabase)   -> http://localhost:8000
  frontend/  React + Vite + Tailwind                               -> http://localhost:5173
```

## Run

**Backend** (Python 3.10+)
```
cd backend
pip install -r requirements.txt
python -m uvicorn app.main:app --reload --port 8000
```
`backend/.env` needs: `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `GEMINI_API_KEY`, `CORS_ORIGINS` (comma-separated frontend origins).
API docs: http://localhost:8000/docs

**Frontend** (Node 20+)
```
cd frontend
npm install
npm run dev
```
`frontend/.env`: `VITE_API_URL=http://localhost:8000` (see `.env.example`).

## How the two parts are connected

| Frontend | Backend |
|---|---|
| Register / login (`services/api.js`) | `POST /api/auth/register`, `POST /api/auth/login` -> Supabase Auth; returns `{name,email,access_token}` |
| Token kept in localStorage and sent as `Authorization: Bearer`; a 401 logs the user out | `get_current_user` validates the token with Supabase |
| Forecast page / dashboard (`useForecast`) | `POST /api/forecast`: body = the frontend's data. With an empty body it reads the merchant's data from Supabase instead |
| Data (account, transactions, events): loaded after login, saved ~1.5 s after each change (`DataContext.jsx`) | `GET /api/data`, `POST /api/data/sync` -> tables `business_settings`, `transactions`, `planned_events` (row-level security, user token forwarded) |
| Chatbot page | `POST /api/chatbot` `{question, context?}`; `context` = same body as forecast |

If the API is unreachable, the frontend still falls back to its local forecast engine (existing behaviour).

## Data sync rules
- Supabase is the source of truth. Each transaction / event has a `uid` (uuid) = its row id. After every change the frontend sends only the difference (upserts + deletes) to `POST /api/data/sync` (idempotent: a retry never duplicates a row).
- The app is not displayed until the user's data has been fetched (`SyncScreen`). Nothing is sent before that first load, so an empty screen can never wipe the database.
- Pending changes are flushed on logout and on page close. If a save fails, a banner is shown and it retries every 8 s. Unconfirmed changes are marked in localStorage (`...:unsynced`) so the next load keeps and pushes them instead of overwriting them.
- First login with an empty database: data already in the browser is uploaded once (migration).
- localStorage is only a cache. `business_settings.initial_balance` stores the raw opening balance.

## Known limits
- Tested against a local mock of the Supabase API, not the real project. The code matches the real schema (`profiles`, `business_settings`, `transactions`, `planned_events`). The signup shop name is saved in `profiles.shop_name` (best effort: ignored if RLS refuses).
- The backend's Supabase fallback (`POST /api/forecast` with an empty body) uses `initial_balance` as the balance at the end of history, unlike the frontend. The frontend always sends its own data, so it does not hit this path.
- If Supabase email confirmation is enabled, new users must confirm their email before first login.
- The chatbot needs a valid `GEMINI_API_KEY` and internet access.
- Security: `.env` shipped inside backend.zip with live keys. Rotate them and never commit `.env`.
