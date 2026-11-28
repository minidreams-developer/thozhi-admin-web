# Cloudflare Worker admin API integration

The Vite admin app calls the existing Cloudflare Worker and does not connect directly to D1/R2. Set the public Worker origin in `.env.local`:

```env
VITE_API_BASE_URL=https://thozhi-payments.itboomitech.workers.dev
VITE_ADMIN_DEMO_MODE=false
```

The admin route paths are defined in `src/services/apiClient.js`. Never place the bootstrap secret, Cloudflare credentials, Razorpay secrets, AI provider keys, or database credentials in Vite variables. The first admin must be created server-side with `POST /admin/auth/create` and the `X-Admin-Bootstrap-Secret` header; that secret must never be sent from this browser app.

## Connected routes

| Frontend operation | Worker route |
| --- | --- |
| Sign in | `POST /admin/auth/login` |
| Current admin/session validation | `GET /admin/auth/me` |
| Session verification | `GET /admin/auth/verify` |
| Sign out/revoke token | `POST /admin/auth/logout` |
| Search/paginate users | `GET /admin/users?page=1&limit=25&search=` |
| All subscriptions | `GET /admin/subscriptions` |
| All coin purchases | `GET /admin/coin-purchases` |
| Per-user subscription history | `GET /admin/users/:userId/subscription` |
| Per-user coin purchase history | `GET /admin/users/:userId/coin-purchases` |

Login returns `{ success, token, expires_in, admin }`. The client stores only the bearer token in `sessionStorage`, sends it as `Authorization: Bearer …`, clears it on logout or a `401`, and validates the session on page load. Login uses no cookie credentials, consistent with the Worker’s wildcard CORS origin.

User records are installation identities from the Worker’s D1 data, not account records. The UI displays only fields returned by the Worker: display name when available, installation ID, DOB, wallet balance, subscription status, and last payment. It does not invent user email, location, or account status.

## Current API boundaries

The Worker API supplied for this integration does not include dashboard statistics, verification records, content moderation, reports, notifications, analytics, audit-log listing, or settings APIs. Those sections are hidden for authenticated admins rather than filled with demo records. The admin dashboard displays an endpoint-unavailable message. Only Users and Payments (coin purchases/subscriptions) are exposed as live sections.

The supplied Worker route supports GET/POST/OPTIONS CORS. Although it has `PATCH /admin/auth/me`, its current `Access-Control-Allow-Methods` omits PATCH, so cross-origin profile updates are not wired from the frontend. Update the Worker CORS method list before enabling that operation. Admin creation remains a server-side bootstrap action and is intentionally not exposed in the UI.

## Setup and validation

```bash
cp .env.example .env.local
npm install
npm run dev
npm run lint
npm run build
```

Use an admin account created by the Worker operator. This frontend does not create local credentials or bypass backend authorization. If using preview-only synthetic data, explicitly set `VITE_ADMIN_DEMO_MODE=true`; never use demo mode to administer production data.
