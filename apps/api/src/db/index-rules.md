# Index rules

Every index on a tenant-owned table starts with `tenant_id`:

- `(tenant_id, created_at)` for lists and reports
- `(tenant_id, barcode)`, `(tenant_id, sku)` for lookups at the counter
- unique keys are per tenant: `(tenant_id, sku)`, not `(sku)`

A query that does not start with `tenant_id` is a bug.
