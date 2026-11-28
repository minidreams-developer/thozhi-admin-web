# Thozli Admin

Responsive React 19 + Vite admin frontend. Cloudflare Worker API routes, setup, and remaining backend gaps are documented in [API_INTEGRATION.md](./API_INTEGRATION.md).

## Run locally

```bash
cp .env.example .env.local
npm install
npm run dev
```

If Vite reports an existing dev server lock, check whether that server is still running. To use another port after confirming the lock is stale:

```bash
npm run dev -- --bypass-lock --port 5174
```

## Checks

```bash
npm run lint
npm run build
```

The project currently uses JavaScript/JSX. Shared API data contracts are in `src/services/api.types.d.ts`; Vite does not type-check declaration files during `npm run build`.
