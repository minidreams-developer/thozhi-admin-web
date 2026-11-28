# Admin API integration status

## Cloudflare Worker connection (current workspace)

This repository is the Vite frontend only. Set `VITE_API_BASE_URL=https://thozhi-payments.itboomitech.workers.dev` in `.env.local`; this URL is public and contains no secret. Do not add D1 credentials, Cloudflare API tokens, Razorpay keys, AI provider keys, or admin passwords to any `VITE_*` variable.

The Worker backend is a separate project and currently exposes consumer/payment routes, not admin authentication or `/admin/*` routes. Therefore this frontend deliberately does not guess route paths or treat `X-Thozhi-User-Id` as admin authentication. The admin screens remain unavailable until the Worker publishes a documented admin API contract and the matching route paths are configured below. An API base URL alone is not enough to enable the UI.

The default is fail-closed: if admin login/current-admin endpoints are not configured, the app shows the unavailable screen instead of opening sample user records. For design-only local preview, set `VITE_ADMIN_DEMO_MODE=true`; demo records are synthetic and must never be used as operational data.

Current Worker features such as `/wallet`, `/subscription`, `/payments/:reference/status`, and stories are user-scoped by the installation ID. They are intentionally not called by the admin client: they do not establish administrator identity or permissions.

## Required backend contract before live admin use

The Worker team needs to implement and document separate admin login/session, current-admin, logout, and permission-protected data endpoints. The existing generic service adapter below is intentionally configurable and throws an explicit configuration error for missing routes. Once those Worker routes and response schemas exist, configure only their relative paths in `.env.local` and update the adapter to match the verified contract. Do not use synthetic data as a substitute for missing D1/API data.

## Repository inspection

This checkout contains a React 19 + Vite JavaScript frontend under `src/`. There is no backend source, router/API service, OpenAPI/Swagger document, authentication implementation, database schema, existing admin type model, or environment configuration. The existing admin views are a frontend prototype with sample records; there are no backend routes to reuse or inspect.

Because no API contract was supplied, this integration does not assign route URLs. `src/services/apiClient.js` reads the API origin and route paths from `VITE_API_*` variables. `src/services/adminApi.js` centralizes the admin operations. Missing route configuration raises an explicit `ENDPOINT_NOT_CONFIGURED` error. The user list and dashboard use configured endpoints when present; sample data remains visible in demo mode and is labeled as sample data.

## Setup

Copy `.env.example` to `.env.local`. Set `VITE_API_BASE_URL` and each endpoint variable to the exact path in the backend API specification. Values must be relative paths such as the backend's documented `/admin/...` route. Do not put passwords, API keys, signing keys, or other secrets in Vite environment variables; `VITE_*` values are shipped to the browser.

When the current-admin route and API origin are configured, the app checks the session before showing admin screens. An unauthenticated response redirects to the login screen. Login supports a backend-provided access token stored in `sessionStorage`, or a secure cookie session using `credentials: include`. A 401 clears the browser token and returns the app to login. Logout clears the token even when the logout call fails. The backend must enforce admin authorization on every endpoint; client-side permission filtering is only a usability aid.

## Endpoint configuration map

Configure only paths that exist on the backend. Resource paths may use `:id` or `{id}` as the identifier placeholder where the operation is keyed by an ID. The HTTP verbs and body conventions below describe the current service adapter; confirm them against the API owner before setting paths, and adjust the adapter if the contract differs.

| Environment variable | Service operation | Current adapter verb |
| --- | --- | --- |
| `VITE_API_ADMIN_LOGIN` | Admin login | POST, public |
| `VITE_API_ADMIN_LOGOUT` | Admin logout | POST |
| `VITE_API_ADMIN_ME` | Current admin/session check | GET |
| `VITE_API_ADMIN_REFRESH` | Refresh session (callable; automatic refresh is not enabled) | POST, public |
| `VITE_API_ADMIN_PASSWORD_RESET` | Request admin password reset | POST, public |
| `VITE_API_ADMIN_PASSWORD` | Change admin password | POST |
| `VITE_API_ADMIN_PROFILE` | Update admin profile | PATCH |
| `VITE_API_ADMIN_PERMISSIONS` | Current admin permissions | GET |
| `VITE_API_ADMIN_DASHBOARD` | Dashboard summary, query receives `range` and `to` | GET |
| `VITE_API_ADMIN_USERS` | Paginated/searchable user list, query receives `page`, `pageSize`, and active filters | GET |
| `VITE_API_ADMIN_USER_DETAIL` | User detail/update/delete | GET, PATCH, DELETE |
| `VITE_API_ADMIN_USER_ACTIVITY` | User activity history | GET |
| `VITE_API_ADMIN_USER_STATUS` | Activate/suspend/block user status | PATCH |
| `VITE_API_ADMIN_USER_ROLE` | Change a user's role | PATCH |
| `VITE_API_ADMIN_USER_PASSWORD_RESET` | Reset a user's password | POST |
| `VITE_API_ADMIN_VERIFICATION_REQUESTS` | Verification list | GET |
| `VITE_API_ADMIN_VERIFICATION_DETAIL` | Verification details/documents | GET |
| `VITE_API_ADMIN_VERIFICATION_REVIEW` | Approve/reject/request re-upload | POST |
| `VITE_API_ADMIN_CONTENT` | Content list | GET |
| `VITE_API_ADMIN_CONTENT_DETAIL` | Content edit/delete/hide | PATCH, DELETE |
| `VITE_API_ADMIN_CONTENT_REVIEW` | Approve/reject content | POST |
| `VITE_API_ADMIN_CONTENT_FEATURE` | Pin/feature content | PATCH |
| `VITE_API_ADMIN_CATEGORIES` | Category list/create/update/delete | GET, POST, PATCH, DELETE |
| `VITE_API_ADMIN_TAGS` | Tag list/create/update | GET, POST, PATCH |
| `VITE_API_ADMIN_REPORTS` | Report list with search/status filters | GET |
| `VITE_API_ADMIN_REPORT_DETAIL` | Report details, assignment, moderation, resolution | GET, PATCH |
| `VITE_API_ADMIN_REPORT_NOTES` | Add an internal report note | POST |
| `VITE_API_ADMIN_NOTIFICATIONS` | Notification history/send | GET, POST |
| `VITE_API_ADMIN_NOTIFICATION_TEMPLATES` | Template list/create/update | GET, POST, PATCH |
| `VITE_API_ADMIN_ANALYTICS` | Analytics report with date filters | GET |
| `VITE_API_ADMIN_ROLES` | Role list/create/update/delete | GET, POST, PATCH, DELETE |
| `VITE_API_ADMIN_AUDIT_LOGS` | Audit log list/search/filter | GET |
| `VITE_API_ADMIN_SETTINGS` | Fetch/update application settings | GET, PATCH |

Expected list responses are either an array or `{ items, page, pageSize, total, totalPages }`. The user table expects user fields `id`, `name`, `email`, `role`, `status`, `location`, and `registeredAt`. Dashboard summary fields are represented by `DashboardSummary` in `src/services/api.types.d.ts`. The login response may include `{ accessToken, admin }`; cookie-based login may omit the token, but the current-admin endpoint must then return the authenticated admin. Agree the final schemas with the backend and validate/normalize them there or in the service adapter.

## Not available in this checkout / remaining backend work

- No backend URL or endpoint paths were provided, so no API request has been verified against a real service.
- The API service methods exist for listed admin modules, but the current UI is wired to live responses only for dashboard summary, current-admin/login/logout, and user-list retrieval. Other screens and mutations remain demo interactions until their backend contracts are confirmed and connected.
- Verification document delivery, support tickets, payments/refunds/subscriptions, notification delivery receipts, and feature flags have no configured service endpoints in this frontend adapter. Add their contracts only after the backend provides routes and authorization rules.
- Token refresh is exposed as a service operation but is not automatic because rotation, cookie, and expiry semantics were not supplied.
- CSRF defenses, login throttling, password policy, encryption, file scanning, backups, and audit immutability must be implemented and verified by the backend/platform. Do not rely on frontend route visibility or hidden actions for security.
- No backend data exists to write integration tests against. No auth, permission, or API error tests have been added; those require a defined API contract or a supplied test server/fixtures.

## Security and transport notes

The client sends a bearer token from session storage when present and also enables credentialed requests for cookie sessions. For cross-origin cookie auth, configure strict CORS and Secure, HttpOnly, SameSite cookies server-side, and add the backend's CSRF token mechanism if required. Production deployments must use HTTPS. The frontend maps 401/403/404/422/5xx responses to user-readable messages and dispatches an auth-expired event on 401.
