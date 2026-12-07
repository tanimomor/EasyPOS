# EasyPOS

A multi-tenant point-of-sale SaaS: Express + TypeScript API, React + TypeScript app, PostgreSQL. Read `docs/architecture.md` before touching the API, and `docs/deployment.md` before choosing anything that needs a server process.

## How to work

- **Commit when a feature is done.** A feature is done when its code, its tests and its doc changes are finished and the checks pass. Then make one git commit without asking. One feature per commit; do not mix unrelated changes.
- **Before each commit** run `npm run lint -w @easypos/api` and `npm run test -w @easypos/api` (the test database needs `docker compose up -d`). Never commit with a failing check. A change under `apps/web` also needs `npm run typecheck -w @easypos/web` and `npm run test -w @easypos/web`.
- **No co-author, no attribution.** A commit message has no `Co-Authored-By` line, no "Generated with" line, no trailer of any kind. The author is the person set in the git config.
- **Message style:** a short subject in the imperative, up to 72 characters (`Add product search by barcode`); a body only when the reason is not obvious from the subject.
- **Do not push** unless asked. Do not commit `.env` files, keys or passwords.
- Docs that a feature changes go in the same commit as the feature.
- **Screens follow `docs/design-system.md`** (colours, type, shape, patterns come from `apps/web/src/styles/tokens.css`; never a raw colour in a component).

## Rules that must not break

- The layers in `docs/architecture.md` (`npm run lint` checks them): controller → service → repository; only repositories run queries; a module uses another only through its `index.ts`.
- Every table of a shop has `tenant_id`, every index on it starts with `tenant_id`, and every repository method takes `tenantId` first.
- Money is an integer in poisha, never a float.
- Stock and money balances are computed from rows that are only added to; nobody types a balance.
- Permissions are checked on the server, not only hidden on the screen.
- DTOs are zod schemas in `packages/shared`; services return DTOs, never database rows.
- File names: kebab-case with a role before the extension (`product.service.ts`); React components in `product-card.tsx`.

## Language

Reply to the owner in Bangla script, short (2 to 4 lines where possible). Code, commands and file names stay in English.
