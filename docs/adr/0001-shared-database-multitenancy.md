# 0001. One shared database, `tenant_id` on every table

Status: accepted.

## Context

EasyPOS is a multi-tenant SaaS that will start on shared hosting (cPanel, one PostgreSQL). Shopify, Slack and Notion keep many customers in one database, separated by a customer id, and split into shards only when they grow. A database per tenant is kept for large or regulated customers.

## Decision

- One PostgreSQL database; every tenant-owned table has `tenant_id`.
- Every index starts with `tenant_id` (see `apps/api/src/db/index-rules.md`).
- Every repository method takes `tenantId` first and puts it in the query.
- Code finds a tenant's database through one place, so a large tenant can later move to its own database without changing the rest.
- Row-level security is added later as a second lock.
- Reports read tables filled ahead of time by cron, never the whole sales history.
- Measure before worrying: `db/seeds/benchmark.ts` fills 50 made-up shops.

## Consequences

Simple to run and cheap on shared hosting. One careless query without `tenant_id` would leak data, which the repository rule, the dependency check and (later) row-level security guard against.
