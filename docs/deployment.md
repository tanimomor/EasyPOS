# Deployment on shared hosting (cPanel)

Written for the Standard plan: Node.js selector, PostgreSQL, cron, SSH, no VPS.

```text
yourdomain.com       React build (static files in public_html)
api.yourdomain.com   Express, started from cPanel "Setup Node.js App"
PostgreSQL           one database for every shop (tenant_id separates them)
cPanel cron          jobs/run.js, every minute
object storage       product pictures (not the hosting disk)
```

## What this means for the code

- One Node process manages the requests, so keep requests short. Every list is paged.
- Keep the PostgreSQL pool small (5 connections); shared servers limit connections.
- No Redis, no queue server, no WebSocket. Background work is `jobs/*.job.ts`, started by cron as `node dist/jobs/run.js`. Work waiting to be done is a row in a table.
- Pictures go to object storage (for example Cloudflare R2 or Supabase Storage), because the hosting limits the number of files.
- Sign-in uses signed tokens, so no session store is needed.
- Reports read pre-added tables filled by a cron job, not the whole sales history.
- Take a `pg_dump` every day and copy it off the server.

## Setting up

1. In cPanel: PostgreSQL database and user; Node.js app with the app root `apps/api`, startup file `app.js`, Node 20 or newer.
2. Environment variables are set in the Node.js app screen, not in a file in the repository.
3. `npm ci && npm run build` over SSH, then `drizzle-kit migrate`.
4. Cron: `* * * * * cd ~/app/apps/api && node dist/jobs/run.js`.
5. Build the React app (`npm run build -w @easypos/web`) and copy `apps/web/dist` to `public_html`. Set `CORS_ORIGINS` on the API to the web address.

## Before buying

Ask the hosting support: which Node versions are available, whether the plan includes PostgreSQL (not only MariaDB), the smallest cron interval, and whether the app may call outside HTTPS addresses (object storage, email).

## Moving to a VPS later

Nothing here is tied to the hosting: the app reads its settings from environment variables and keeps no state on disk. Moving means a Dockerfile and a new host.

## Production on Vercel and Neon

Two Vercel projects from the same repository, and one Neon database.

**1. The database (Neon).** Make a project and copy two addresses: the **pooled** one (its host has `-pooler`) and the **direct** one. Nothing is created by hand: the migrations make the tables.

**2. The API project.** Import the repository, set the **Root Directory** to `apps/api`. `apps/api/vercel.json` does the rest: it installs from the repository root, builds, runs the migrations (`node dist/db/migrate.js`) on every deploy, and sends every address to the function in `apps/api/api/index.js`. Set these environment variables for Production:

| Name | Value |
|---|---|
| `DATABASE_URL` | the Neon **pooled** address |
| `DATABASE_URL_UNPOOLED` | the Neon **direct** address (used only by the migration) |
| `DB_POOL_MAX` | `2` (every warm function keeps its own connections) |
| `JWT_SECRET` | 32 or more random characters: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
| `NODE_ENV` | `production` |
| `CORS_ORIGINS` | the address of the web project, for example `https://easypos.vercel.app` (several, comma separated). An entry may use `*` as a wildcard, e.g. `https://*.mocommerce.biz` to allow every subdomain |

Check it: open `https://<api-project>.vercel.app/health`; it says `{"status":"ok"}` when the database answers.

**Item pictures (Vercel Blob).** In the API project open **Storage**, create a **public** Blob store (or connect an existing one) and redeploy. Vercel then sets `BLOB_STORE_ID` and the API can upload. On your own computer put the store's read-write token in `apps/api/.env` as `BLOB_READ_WRITE_TOKEN`. Without either, everything works except uploading a picture. The free plan includes 1 GB and 2,000 uploads a month.

**3. The web project.** Import the repository again, **Root Directory** `apps/web` (`apps/web/vercel.json` has the commands and sends every address to `index.html`). Set `VITE_API_URL` to `https://<api-project>.vercel.app/api` and deploy again after changing it (it is read when the app is built).

**4. First use.** Open the web address, press **Open a shop**, then add items. Sign-in uses the shop code, email and password.

Notes: the API is stateless (signed tokens, no disk), so it fits a function. The sign-in rate limit counts in memory, so it is per warm copy; move it to the database if abuse becomes a worry. The cron jobs in `jobs/` are not used yet; when one is needed, use Vercel Cron to call it. Neon sleeps when idle, so the first request after a quiet time takes a second or two longer. Change a secret and redeploy to apply it; changing `JWT_SECRET` signs everyone out.

## The web app on Vercel only (while the API is on cPanel)

The React app is static, so it can also be served from Vercel on its own. Import the repository, set the **Root Directory** to `apps/web`. Set `VITE_API_URL` to the API address, and the API's `CORS_ORIGINS` must name the Vercel address.
