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
