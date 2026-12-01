# Beeba Boys — Backend

Express + MongoDB Atlas backend that powers the Beeba Boys storefront, booking/enquiry intake, and the studio admin dashboard. A single Node process serves the API, the public client build (`/`), the admin dashboard (`/admin`), and the gallery assets (`/site-assets`).

## Requirements

- Node.js **>= 22.5**
- npm
- A MongoDB Atlas cluster (or any MongoDB server reachable through `MONGODB_URI`)

## Quick start

```bash
cd server
cp .env.example .env        # then set MONGODB_URI and your secrets
npm install
npm run build               # builds admin/ and ../client/dist (if the client exists)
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

On first boot the server connects to MongoDB, creates indexes, and seeds default content only into empty collections.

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
| `MONGODB_URI` | — (required) | MongoDB Atlas connection string |
| `MONGODB_DB_NAME` | `beeba_boys` | Database name |
| `PORT` | `4000` | HTTP port |
| `NODE_ENV` | — | Set `production` in production |
| `ADMIN_USERNAME` | `admin` | Admin login username |
| `ADMIN_PASSWORD_HASH` | — | Preferred scrypt hash, required in production |
| `ADMIN_PASSWORD` | dev-only default | Plaintext password fallback for local development only |
| `ADMIN_SESSION_SECRET` | dev secret | HMAC key for session cookies, required in production |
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
| `MONGODB_SERVER_SELECTION_TIMEOUT_MS` | `10000` | Atlas connection timeout |
| `MONGODB_MAX_POOL_SIZE` | `10` | MongoDB connection pool size |

### Production safety

When `NODE_ENV=production`, the server refuses to start unless:

- `ADMIN_SESSION_SECRET` is set to a unique value of at least 32 characters.
- `ADMIN_PASSWORD_HASH` is set (or `ADMIN_PASSWORD` is set to a non-default value).

This prevents accidentally running production with the development session secret or the insecure default admin password.

### Auth

Sessions are signed HMAC tokens delivered in an `HttpOnly`, `SameSite=Lax` cookie (`Secure` in production). `Authorization: Bearer <token>` is also accepted for programmatic clients. Login is rate limited to 8 attempts per 15 minutes per IP.

To stop using a plaintext password, generate a hash and set it in `.env`:

```bash
npm run hash-password -- "your-strong-password"
# ADMIN_PASSWORD_HASH=scrypt$...
```

### Email notifications

When `STUDIO_EMAIL` plus either SMTP or Resend is configured, new bookings and enquiries trigger a notification email. Delivery is best-effort and never blocks or fails the API request; the record is always stored.

## MongoDB collections

| Collection | Purpose | Indexes |
| --- | --- | --- |
| `settings` | Studio settings and newsletter subscribers | unique `key` |
| `bookings` | Booking requests | `created_at`, `status`, `date+time` |
| `enquiries` | Contact enquiries | `created_at`, `status` |
| `services` | Service menu | `active+sort_order` |
| `barbers` | Studio team | `active+sort_order` |
| `gallery` | Gallery items | `active+sort_order` |
| `testimonials` | Client reviews | `approved+sort_order` |

MongoDB `_id` values are ObjectIds internally and are exposed to clients as string `id` fields. `created_at` is stored as a BSON `Date` and serialized to the existing `YYYY-MM-DD HH:MM:SS` format so the storefront and admin keep working unchanged.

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

1. Build the bundles: `npm run build` (or `npm run admin:build` if the client source is absent).
2. Set production env: `MONGODB_URI`, `MONGODB_DB_NAME`, `NODE_ENV=production`, a strong `ADMIN_SESSION_SECRET`, `ADMIN_PASSWORD_HASH`, `CLIENT_ORIGIN`, and email settings if desired.
3. Run `npm start` behind a reverse proxy (Caddy/Nginx) with HTTPS.
4. If behind a proxy, set `TRUST_PROXY=true` so login rate limiting uses real client IPs.

Back up data with MongoDB Atlas backups/snapshots. The legacy local database files under `data/` are no longer used by the application.

## Tests

```bash
npm test
```

Tests start an isolated local `mongod` on a random port with a temporary data directory, run against a unique test database, and clean up afterwards. They never connect to a production Atlas cluster. If you prefer to use an existing throwaway MongoDB server, set `MONGODB_URI_TEST`; the suite still uses a unique database name and drops it when finished.

Coverage includes public site content, booking/enquiry validation and creation, newsletter subscriptions, admin authentication, dashboard responses, pagination, admin CRUD, invalid ObjectIds, settings, and password hashing.
