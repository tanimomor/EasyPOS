# EasyPOS

A multi-tenant point-of-sale SaaS. Express + TypeScript API, React + TypeScript app, PostgreSQL.

See [docs/architecture.md](docs/architecture.md) and [docs/deployment.md](docs/deployment.md). The look is in [docs/design-system.md](docs/design-system.md). How to work here (commit after each finished feature, no co-author line, the checks to run first) is in [CLAUDE.md](CLAUDE.md).

```text
apps/api         Express API
apps/web         React app
packages/shared  DTOs (zod) and helpers used by both
docs             notes and decisions
```

## Run it

```bash
npm install
docker compose up -d                                   # PostgreSQL on port 5433
cp apps/api/.env.example apps/api/.env                 # then put a JWT_SECRET in it
npm run db:migrate
npm run dev:api
```

```bash
npm run test -w @easypos/api     # needs the database above
npm run lint -w @easypos/api
```

The tests use their own database, `easypos_test`. Create it once:

```bash
docker exec easypos-postgres-1 psql -U easypos -d postgres -c "CREATE DATABASE easypos_test;"
```
# EasyPOS
# EasyPOS
# EasyPOS
# EasyPOS
