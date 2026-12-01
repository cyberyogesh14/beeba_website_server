# Beeba Boys — Backend

Express + SQLite backend that powers the Beeba Boys storefront, booking/enquiry intake, and the studio admin dashboard. A single Node process serves the API, the public client build (`/`), the admin dashboard (`/admin`), and the gallery assets (`/site-assets`).

## Requirements

- Node.js **>= 22.5** (uses the built-in `node:sqlite` module)
- npm

## Quick start

```bash
cd server
cp .env.example .env        # then edit the values
npm install
npm run build               # builds admin/ and ../client/dist
npm start                   # http://localhost:4000
```

- Storefront: `http://localhost:4000/`
- Admin: `http://localhost:4000/admin/`
- API: `http://localhost:4000/api`

For local development with hot reload:

```bash
npm run dev            # API on :4000
npm run admin:dev      # admin on :5174 (proxies /api to :4000)
```

The database is created and seeded automatically at `data/beeba.sqlite` on first boot.

## Scripts

| Script | Description |
| --- | --- |
| `npm run dev` | Start the server with `--watch` |
| `npm start` | Start the server |
| `npm test` | Run the API test suite (`node --test`) |
| `npm run build` | Build both admin and client bundles |
| `npm run admin:build` | Build the admin dashboard only |
| `npm run client:build` | Build the storefront only |
| `npm run admin:dev` | Run the admin Vite dev server |
| `npm run hash-password -- "pw"` | Generate an `ADMIN_PASSWORD_HASH` |

## Environment variables

See `.env.example` for the full list. Key options:

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `4000` | HTTP port |
| `DB_PATH` | `./data/beeba.sqlite` | SQLite file path |
| `ADMIN_USERNAME` | `admin` | Admin login username |
| `ADMIN_PASSWORD` | `beebaboys2026` | Plaintext admin password (dev only) |
| `ADMIN_PASSWORD_HASH` | — | Preferred scrypt hash; takes priority over `ADMIN_PASSWORD` |
| `ADMIN_SESSION_SECRET` | dev secret | HMAC key for session cookies |
| `CLIENT_ORIGIN` | — | Comma-separated allowed CORS origins |
| `CLIENT_DIST` | `../client/dist` | Storefront build directory |
| `ADMIN_DIST` | `./admin/dist` | Admin build directory |
| `SITE_ASSETS_DIR` | `../client/src/assets` | Raw `/site-assets/*` images |
| `TRUST_PROXY` | `false` | Set `true` behind a reverse proxy |
| `COOKIE_SECURE` | prod auto | Force `Secure` on the session cookie |
| `STUDIO_EMAIL` | — | Recipient for booking/enquiry notifications |
| `MAIL_FROM` | — | From address for notifications |
| `SMTP_HOST`/`SMTP_PORT`/`SMTP_USER`/`SMTP_PASS`/`SMTP_SECURE` | — | SMTP transport |
| `RESEND_API_KEY` | — | Resend HTTP API (used when SMTP is not configured) |

### Auth

Sessions are signed HMAC tokens delivered in an `HttpOnly`, `SameSite=Lax` cookie (`Secure` in production). `Authorization: Bearer <token>` is also accepted for programmatic clients. Login is rate limited to 8 attempts per 15 minutes per IP.

To stop using a plaintext password, generate a hash and set it in `.env`:

```bash
npm run hash-password -- "your-strong-password"
# ADMIN_PASSWORD_HASH=scrypt$...
```

### Email notifications

When `STUDIO_EMAIL` plus either SMTP or Resend is configured, new bookings and enquiries trigger a notification email. Delivery is best-effort and never blocks or fails the API request; the record is always stored.

## API reference

### Public

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/health` | Health/uptime check |
| `GET` | `/api/public/site` | Settings, services, barbers, gallery, testimonials |
| `POST` | `/api/public/bookings` | Create a booking request |
| `POST` | `/api/public/enquiries` | Create an enquiry |
| `POST` | `/api/public/newsletter` | Subscribe an email |
| `GET` | `/api/public/health` | Legacy health check with booking count |

### Auth

| Method | Path | Description |
| --- | --- | --- |
| `POST` | `/api/auth/login` | `{ username, password }` → sets session cookie |
| `POST` | `/api/auth/logout` | Clears the session cookie |
| `GET` | `/api/auth/me` | Current admin |

### Admin (requires session)

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/api/admin/dashboard` | Stats, weekly activity, recent items |
| `GET` | `/api/admin/:resource` | Paginated list (`search`, `limit`, `offset`, filters) |
| `GET` | `/api/admin/:resource/:id` | Fetch one record |
| `POST` | `/api/admin/:resource` | Create a record |
| `PATCH` | `/api/admin/:resource/:id` | Update a record |
| `DELETE` | `/api/admin/:resource/:id` | Delete a record |
| `GET` | `/api/admin/settings` | Read all settings |
| `PATCH` | `/api/admin/settings` | Save settings |

Resources: `bookings`, `enquiries`, `services`, `barbers`, `gallery`, `testimonials`.

Booking statuses: `pending`, `confirmed`, `completed`, `cancelled`.
Enquiry statuses: `new`, `read`, `replied`, `archived`.

## Deployment

1. Build the bundles: `npm run build`.
2. Set production env: `NODE_ENV=production`, a strong `ADMIN_SESSION_SECRET`, `ADMIN_PASSWORD_HASH`, `CLIENT_ORIGIN`, and email settings if desired.
3. Run `npm start` behind a reverse proxy (Caddy/Nginx) with HTTPS.
4. If behind a proxy, set `TRUST_PROXY=true` so login rate limiting uses real client IPs.

Back up `data/beeba.sqlite` (plus `-wal`/`-shm`) to preserve bookings and content.

## Tests

```bash
npm test
```

Tests spin up the app on an ephemeral port against a temporary SQLite database and cover public intake, auth/cookies, admin CRUD, settings, validation, and password hashing.
