# EasyPOS architecture

A multi-tenant point-of-sale SaaS. Plain and easy to follow, and strict where it matters for keeping it maintainable. No DDD ceremony: one folder per feature, and four kinds of file in it.

```text
apps/api         Express + TypeScript + PostgreSQL (Drizzle ORM)
apps/web         React + TypeScript
packages/shared  DTOs (zod schemas and their types) and helpers used by both
docs             this file, deployment notes, decisions (adr/)
```

It is an npm workspace: `apps/*` and `packages/*`.

## The API

```text
apps/api/
  app.js              the file the hosting panel starts (loads dist/main.js)
  drizzle/            database migrations
  src/
    main.ts  app.ts  routes.ts
    config/           env.ts  (environment read and checked once, at start)
    db/               client, transaction helper, schema index, seeds
    middleware/       authenticate, authorize, tenant, validate, error-handler, rate-limit, request-logger ...
    lib/              errors, logger, password (scrypt), jwt, tokens, pagination, money, clock
    modules/          one folder per resource (below)
    jobs/             scripts the hosting cron runs
  tests/              unit, integration, e2e
```

### A module

Every folder in `src/modules/` (`products`, `sales`, `clients` ...) has the same files:

| File | Job |
|---|---|
| `product.routes.ts` | URL → controller, with the middleware (auth, permission, validation) |
| `product.controller.ts` | HTTP only: read the request, call one service method, send the response |
| `product.service.ts` | the business rules; one method per use case; starts transactions |
| `product.repository.ts` | **the only place with database queries** |
| `product.schema.ts` | the Drizzle table definition |
| `product.mapper.ts` | database row → DTO |
| `index.ts` | what other modules may use (the service) |

```text
request → routes → validate (zod DTO) → controller → service → repository → PostgreSQL
```

### Rules (checked by `.dependency-cruiser.cjs`)

1. A controller calls the service, never a repository or the database.
2. A service knows nothing about Express (no `req`, no `res`).
3. Only repositories run queries.
4. A module uses another module only through its `index.ts` (its service), never its repository. The one exception: a table may name another module's table in a foreign key (`users.tenant_id` points at `tenants`); it must not query it.
5. `lib/`, `middleware/`, `db/` and `config/` know no module.

Rule 4 is the one that keeps the code from tangling as it grows.

### Repositories

A repository file holds an interface (`UserRepository`) and the class that implements it (`DrizzleUserRepository`). The service receives the interface in its constructor. Each module's `index.ts` has a one-line factory (`createUserService(db)`), and `routes.ts` calls the factories once to wire everything. A method that must run inside a transaction takes an optional last argument `tx`; the service starts the transaction with `withTransaction`. Tests give the service a fake repository, so business rules are tested without a database.

### DTOs

DTOs are zod schemas in `packages/shared/src/<resource>/<resource>.dto.ts`, with their types (`CreateProductDto`, `ProductDto`). The API validates every request body and query with them, and the React app uses the same types, so the two sides cannot disagree. Services return DTOs (or plain objects), never database rows.

### Multi-tenancy

- Every tenant-owned table has `tenant_id` (`db/tenant-columns.ts`).
- The `tenant` middleware reads the tenant from the signed-in user and puts it on the request.
- Every repository method takes `tenantId` as its first argument and puts it in the query. A method without it does not compile.
- Permissions are checked on the server by `authorize`; the UI only hides things.
- `subscriptions` decides which features and limits a tenant has.

### Other conventions

- Money is an integer in the smallest unit (poisha), never a float. Quantities are integers.
- Errors: services throw `AppError` subclasses (`NotFoundError`, `ConflictError` ...); one `error-handler` turns them into responses.
- Stock, money and balances are computed from rows that are only added to (a stock movement, a payment), never typed in.
- Background work (`jobs/`) is a script run by cron; no queue server.
- Tests sit in `tests/` by kind; a service's unit test is `tests/unit/products/product.service.test.ts`.

## Modules

| Group | Modules |
|---|---|
| Accounts and access | `auth`, `users`, `roles`, `audit-logs` |
| SaaS | `tenants` (a shop's own record and sign-up), `subscriptions` (plans and what each allows), `billing` (taking payment for a plan, invoices), `platform` (the owner's screens over all shops) |
| Shop | `employees`, `products`, `item-groups`, `transfers`, `imeis`, `discounts`, `categories`, `brands`, `stock`, `sales`, `clients` (customers and suppliers), `purchases`, `expenses`, `accounts`, `reports`, `settings`, `shop-visits`, `stock-audits`, `banks`, `checks`, `assets`, `utility-docs`, `promotions`, `targets`, `installments`, `warranties`, `monthly-bills`, `vehicles`, `mobile-banking`, `cylinders`, `payroll` |
| Support | `sync` (offline sales), `notifications` (email and SMS), `files` (pictures) |

## Items API

All routes are under `/api`, need `Authorization: Bearer <access token>`, and work only on the signed-in shop's rows. Prices are whole poisha, quantities whole numbers.

| Module | Routes | Permission |
|---|---|---|
| `item-groups` (category, sub category, department, company, unit, Purchase From) | `GET /item-groups?kind=`, `POST`, `PATCH /:id`, `DELETE /:id` (409 `in_use` while an item uses it) | `product.read` / `product.write` |
| `products` (items) | `GET /products?search=&flags=&sort=&page=&limit=`, `GET /products/by-code/:code`, `GET /products/next-code`, `GET /products/stats`, `POST`, `GET /:id`, `PATCH /:id`, `POST /:id/change-code`, `GET /products/barcode-changes` | `product.read` / `product.write` |
| `stock` | no routes; `StockService.balances` and `record` for other modules. Stock = sum of `stock_movements`, lines are only added | |
| `transfers` | `GET /transfers?from=&to=`, `GET /transfers/next-invoice`, `POST /transfers` (moves stock out and in, in one transaction; stock may go below zero) | `stock.read` / `stock.write` |
| `imeis` | `GET /imeis?search=`, `PATCH /imeis/:id` (serials are made by purchases later) | `product.read` / `product.write` |
| `discounts` | `GET /discounts`, `GET /discounts/next-ref`, `POST /discounts` (the amount is worked out by the server from the retail price) | `product.read` / `product.write` |
| `settings` | `GET` and `PUT /settings/label-design` | `product.read` / `product.write` |
| `settings` | `GET` and `POST /settings/list-options` (names a shop adds to the district, thana, marketer, employee, customer category, colour and size drop-downs) | `customer.read` / `customer.write` |
| `settings` | `GET` and `PUT /settings/branch-info` (name, mobile, address, logo). The branch ID is made from the shop code, not stored, so it never changes | `settings.read` / `settings.write` (owner and manager may read; only the owner may change it) |

Notes: a sub category belongs to one category (its `parentId`) and its name is unique inside it; a category with sub categories cannot be deleted. An item may name a sub category (of its own category) and a Purchase From (who it is bought from, like ABC House); both are optional. Purchase From is still its own list; it is not yet linked to the suppliers in `clients`. An item code is unique per shop whatever its letter case; changing it goes through `change-code`, which writes the Item Barcode Change line in the same transaction. The `products` repository reads `stock_movements` with a sub-select only to sort by stock (the dashboard's low-stock list); it never writes it. `item-groups` is told by `routes.ts` whether an item uses a group, so the two modules do not import each other.

## Client API

| Routes (under `/api/clients`) | Permission |
|---|---|
| `GET /?search=&kind=&district=&thana=&roadId=&active=&sort=&page=&limit=`, `GET /:id`, `GET /next-code`, `GET /stats`, `POST /` | `customer.read` / `customer.write` |
| `GET`, `POST /roads`, `PATCH`, `DELETE /roads/:id` (409 `in_use` while a client is on it) | `customer.read` / `customer.write` |
| `GET /cards?search=&page=&limit=`, `GET /cards/next-no`, `POST /cards` (a membership card needs a customer) | `customer.read` / `customer.write` |

One list holds customers and suppliers (`type` customer, supplier or both). A client's `balance` is what they owe us (negative: we owe them): the opening balance plus the lines of `client_entries`, which purchases and sales add through `ClientService.record` inside their own transaction.

## Client money API

`/api/client-receives` and `/api/client-payments` (the same routes, `customer.read` / `customer.write`): `GET /?search=&from=&to=&page=&limit=`, `GET /next-invoice`, `POST /`. A receive is for a customer (or both), a payment for a supplier (or both). The server numbers it (`CR-202612.1.1`, `CP-202612.1.1`, each its own count) and in the same transaction adds a line to the client's account: a receive lowers the balance by the amount and the discount, a payment raises it by the same. The row is never changed or deleted.

## Purchase API

All routes are under `/api/purchases` and need `purchase.write`, also for reading.

| Route | What it does |
|---|---|
| `GET /?kind=&search=&from=&to=&status=&page=&limit=`, `GET /:id` | `kind` is `purchase-order`, `purchase` or `purchase-return` |
| `GET /next-invoice?kind=`, `GET /summary` | the next number; sums by day and hour for the Dashboard |
| `POST /` | the server works out every sum, and saves the document with its effects in one transaction |

A purchase brings stock in, sets the item's purchase, retail and wholesale price, and adds what we owe to the supplier's account; paying more than the net is cut to the net. A return takes stock (damaged pieces too) and money back. An order moves nothing and turns `Received` once a purchase is made from it. Items marked "non count stock" move no stock.

The shared parts of purchases and sales are `db/document-columns.ts`, `db/document-repository.ts`, `lib/document.ts` and, for the sums, `packages/shared/src/trade/`.

## Sales API

All routes are under `/api/sales`, with `sale.read` / `sale.create`.

| Route | What it does |
|---|---|
| `GET /?kind=&search=&from=&to=&status=&delivered=&page=&limit=`, `GET /:id` | `kind` is `sales-order`, `sale` or `sales-return`; held sales only with `status=Hold` |
| `GET /next-invoice?kind=`, `GET /summary` | the next number; the Dashboard's figures |
| `POST /` | `hold: true` parks a sale |
| `POST /:id/resume` | hands a held sale back and removes it from the hold list |
| `POST /:id/deliver` | marks a sale delivered, once |

A sales order needs a customer (Sales Entry asks for one too; POS may sell to a walk-in "Cash" customer). A sale takes stock out (stock may go below zero) and writes the money on the customer's account. An amount left due needs a customer, and a sale may not take the customer past the credit limit; the customer's row is locked while this is checked. A row with a negative qty is a piece taken back at the counter; the whole total may not go below zero. A sales return puts only the good pieces back in stock. An order turns `Billed` once a sale is made from it; until then `PUT /:id` writes over it (it moved no stock and no money), keeping its number and date.

## Shop Visit API

All routes are under `/api/shop-visits`, `customer.read` / `customer.write` (a cashier has both).

| Route | What it does |
|---|---|
| `GET /?search=&from=&to=&page=&limit=`, `POST /`, `PATCH /:id`, `DELETE /:id` | newest visit date first; not linked to `clients`, since a visit may be to a prospect with no client row yet |

## Stock Audit API

All routes are under `/api/stock-audits`, `stock.read` / `stock.write`.

| Route | What it does |
|---|---|
| `GET /?date=&page=&limit=`, `POST /`, `PATCH /:id`, `DELETE /:id` | the system stock is read on the server, never sent by the screen; counting the same item again on the same day replaces the first count instead of adding a second row |

## Bank API

`bank.read` / `bank.write` (owner and manager; not a cashier).

| Routes | What it does |
|---|---|
| `GET /banks?active=`, `POST /banks`, `PATCH /banks/:id` | `balance` is the opening plus every receive, minus every payment and charge — worked out, never typed |
| `GET`, `POST /bank-receives`, `/bank-payments`, `/bank-charges` (same shape, three directions) | each numbers its own list (`BR-`, `BP-`, `BC-`); a row is never changed or deleted, like client money |

## Pending Check API

`bank.read` / `bank.write`.

| Routes | What it does |
|---|---|
| `GET`, `POST /pending-checks`, `PATCH`, `DELETE /pending-checks/:id` | a check held for a customer (to receive) or a supplier (to send); numbered `PCE-1`, `PCE-2` ... |
| `GET`, `POST /check-receives`, `/check-payments`, `PATCH /:id` | a pending check paid out or received, by cash or through a bank; its `balance` is the matching pending check's amount at the moment it is saved |

## Asset API

`bank.read` / `bank.write`.

| Routes | What it does |
|---|---|
| `GET /assets?status=`, `POST /assets`, `PATCH /assets/:id` | numbered `AST-0001`; `bookValue` (the cost less its depreciation, never below the salvage value) is worked out for today, on the server |
| `GET`, `POST /assets/maintenance`, `DELETE /assets/maintenance/:id` | a repair or service cost against an asset |
| `GET`, `POST /assets/disposals` | sells, scraps or writes off an asset: the book value is read on the server and the asset's status changes in the same transaction; refuses a second disposal (409 `already_disposed`) |

## Accounts API

`expense.write`, for both reading and writing, like `purchase.write` (an owner and a manager; not a cashier).

| Routes | What it does |
|---|---|
| `GET`, `POST /account-items`, `PATCH`, `DELETE /account-items/:id` | an income or expense head ("Office Rent"), numbered `itemId` 1, 2, 3 ... |
| `GET`, `POST /account-incomes`, `/account-expenses`, `DELETE /:id` | a voucher of lines (a head and an amount); each line's amount and the voucher's total are worked out on the server, never trusted from the screen |
| `GET`, `POST /item-wise-incomes`, `/item-wise-expenses`, `DELETE /:id` | a client, one item, the money, and whether it counts in profit; the client and item are kept as what was typed, not linked to `clients` or `products` |
| `GET`, `POST /other-bills` | a billed invoice of lines, with `due` (the total less what was paid, never below zero) worked out on the server |
| `GET`, `POST /cash-transfers`, `DELETE /:id` | moves cash from one named branch to another (refuses the same branch on both sides) |
| `GET`, `POST /cash-adjustments`, `DELETE /:id` | a cash short or excess found at the till; the branch name comes from Branch Info, not typed here |

## Utility Documents API

`stock.read` / `stock.write`. A transfer (branch to branch), a quotation, a chalan (a delivery note) or a damage report: a paper document of lines, kept for the record. Each moves no stock (there is only one branch today).

| Routes | What it does |
|---|---|
| `GET`, `POST /transfer-docs`, `/quotations`, `/chalans`, `/damages`, `DELETE /:id` | each line's amount and the document's totals (transport, a discount percent or amount, cash, due) are worked out on the server; a discount percent is used over a typed amount when both are given |

## Promotions API

`product.read` / `product.write`.

| Routes | What it does |
|---|---|
| `GET`, `POST /coupons`, `PATCH /:id` | a discount code; `discount` is a percent (0-100) when `type` is Percent, otherwise whole poisha; the code is unique per shop (409 `code_taken`) |
| `GET`, `POST /gift-cards`, `PATCH /:id` | a prepaid card; the card number is unique per shop (409 `card_no_taken`) |

## Target API

`target.read` / `target.write`.

| Routes | What it does |
|---|---|
| `GET /targets?type=&period=`, `POST /targets`, `PATCH /targets/:id` | a sales goal for an employee, item, company, category or branch; refuses an end date before the start date |

## Installment API

`customer.read` / `customer.write` (a cashier has both).

| Routes | What it does |
|---|---|
| `GET /installments?from=&to=`, `POST /installments`, `PATCH /installments/:id` | numbered `INST-202612.1.1`; `remaining` (total less down, never below zero) is worked out on the server |

## Warranty API

`customer.read` / `customer.write`.

| Routes | What it does |
|---|---|
| `GET /warranties?status=&from=&to=`, `POST /warranties`, `PATCH /warranties/:id` | one row per product; every product received together shares one warranty ID (`W-202612.1`), made on the server; `PATCH` moves a case Pending → Sent → Returned → Delivered |

## Monthly Bill API

`customer.read` / `customer.write`.

| Routes | What it does |
|---|---|
| `GET`, `POST /bill-items`, `PATCH /:id` | a billable item ("Internet"), numbered `GBI00001` |
| `GET`, `POST /billings` | a bill of lines; each line's amount and the bill's total/net (after a discount percent or amount, then a tax percent or amount) are worked out on the server |
| `GET`, `POST /bill-settings` | one customer's bill for a month, with the same discount/tax math as a billing |

## Vehicle API

`vehicle.read` / `vehicle.write`.

| Routes | What it does |
|---|---|
| `GET`, `POST /vehicles`, `PATCH`, `DELETE /:id` | a vehicle; the number is unique per shop (409 `number_taken`) |
| `GET`, `POST /drivers`, `PATCH`, `DELETE /:id` | a driver |
| `GET`, `POST /vehicle-collections`, `PATCH /:id` | a day's deposit for one vehicle; `deposit` defaults to the vehicle's daily target and `driverId` to the one assigned, when not given |
| `GET`, `POST /vehicle-expenses`, `DELETE /:id` | a repair, tax or other cost, numbered `CNGSVC-202612.1` |
| `GET`, `POST /vehicle-downtimes`, `PATCH`, `DELETE /:id` | a vehicle off the road; `loss` defaults to the daily target times the days down, when not given |

## Mobile Banking API

`bank.read` / `bank.write`.

| Routes | What it does |
|---|---|
| `GET`, `POST /mb-services`, `PATCH /:id` | a wallet or recharge service (bKash, Flexiload ...) |
| `GET`, `POST /mb-entries`, `DELETE /:id` | a transaction; the cash and e-money effect is worked out from the type on the server (except a Balance Adjust, which is trusted); a due entry opens or adds to a due-book person in the same transaction |
| `GET`, `POST /mb-people`, `DELETE /:id` | the due book (who owes the shop, and whom the shop owes) |
| `GET`, `PUT /mb-settings` | the opening hand cash, kept under the shop's settings like Branch Info |

## Cylinder API

`vehicle.read` / `vehicle.write`.

| Routes | What it does |
|---|---|
| `GET`, `PUT /cylinder-setup` | the certificate letterhead and default test criteria, kept under the shop's settings like Branch Info; `null` until first saved |
| `GET`, `POST /cylinder-tests`, `DELETE /:id` | a hydrostatic re-test certificate; the certificate number (setup's prefix + padded sequence), the elastic expansion, its percent of total expansion, the pass/fail result (against the setup's or the test's own P.E. limit) and the next test date (setup's re-test months after the test date) are all worked out on the server |

## Employee API

All routes are under `/api/employees` with `employee.read` / `employee.write` (the owner and the manager have them, a cashier does not).

| Route | What it does |
|---|---|
| `GET /?search=&active=&page=&limit=` | newest first; the search looks in name, employee ID, mobile and designation |
| `GET /next-code`, `GET /:id` | the next ID (`EMP-202612.1.1`); one employee |
| `POST /` | the server numbers it and records who entered it |
| `PATCH /:id` | changes only the fields sent; the ID never changes; an end date before the join date is refused |

Money is whole poisha. What the shop owes an employee is the opening balance less the salary payments: it is worked out, never typed. A picture is saved with `POST /api/files/images` and its address kept in `imageUrl` (the web app does not send one yet).

## Payroll API

The `payroll` module, under `employee.read` / `employee.write` (a cashier has neither).

| Routes | What it does |
|---|---|
| `GET`, `POST /wages-items`, `PATCH /:id` | the honorarium catalogue; the server numbers each item (`WI00001`) |
| `GET`, `POST /honoraria`, `PATCH /:id` | each line's amount, and the total, are worked out from `qty` and `price`, never trusted from the screen |
| `GET`, `POST /salary-settings` | a basic/overtime/absence note; `totalSalary` and `grandTotal` are worked out on the server; an employee is required unless `all` is set |
| `GET`, `POST /salary-payments`, `PATCH /:id` | a disbursement; the employee's name, mobile and address are copied in from the employee record, not typed |
| `GET`, `POST /attendance`, `PATCH /:id` | one row per date; a second save for the same date replaces the marks instead of adding another row |
| `GET /sr-commissions` | read only so far: no entry screen exists for it yet |

## Notes API

`notes`, under `note.read` / `note.write` (a cashier has neither). A quick personal note: `title`, `body`, and three independent flags (`pinned`, `archived`, `trashed`) — not one status, so a note can be both pinned and archived. `GET /notes`, `POST /notes`, `PATCH /notes/:id`, `DELETE /notes/:id`. The screen (`/security/sorol-note`, "Sorol Note") keeps every note loaded and filters by tab (All, Pinned, Archived, Trash) and search on the client; deleting only removes a note that is already in Trash, otherwise the delete button moves it there.

## Tasks API

`tasks`, under `task.read` / `task.write` (a cashier has neither). The server numbers each task (`TASK-00001`), and resolves `assignedToName` from `assignedToId` (an employee) the same way Payroll resolves an employee's name — never trusted from the screen. `reminded` is not stored: it is worked out on every read, from whether `remindDate` has come and the task is not `completed` yet. `GET /tasks`, `POST /tasks`, `PATCH /tasks/:id` (searches the task number and name, filters by date). The screens are `/security/task` (entry) and `/security/task-list`.

## Reminders API

`reminders`, under `reminder.read` / `reminder.write` (a cashier has neither). The server numbers each reminder (`REM-00001`) and works out `day` — the weekday of `date` — on every read, from the calendar date itself, never a time zone. `GET /reminders`, `POST /reminders`, `PATCH /reminders/:id` (searches the invoice number, name and remarks, filters by date). The screens are `/security/reminder-entry` and `/security/reminder-list`.

## Tickets API

`tickets`, under `ticket.read` / `ticket.write` (a cashier has neither). A support ticket: `category`, `subject`, `description`, up to 5 `attachments` (picture URLs already uploaded through `POST /files/images`), a `status` (`Open`/`Closed`) and a `replied` flag staff set by hand — there is no reply thread or notification engine here. The server numbers each ticket (`TI-00001`). `GET /tickets`, `POST /tickets`, `PATCH /tickets/:id` (searches the ticket id, subject and description). The screens are `/security/new-ticket` and `/security/view-ticket`.

## Pictures

`POST /api/files/images` (`product.write`) takes one JPG, PNG or WEBP of up to 4 MB as the request body, checks the bytes really are a picture, saves it under `shops/<tenant>/` in Vercel Blob (`lib/storage.ts`) and returns its public address. An item keeps that address in `imageUrl`; the server accepts only an address in the shop's own folder, and deletes the old picture when an item's picture changes. The web app makes a picture smaller (800px) before sending it. A picture's address is public to whoever has it.

## Tenant data

The decision and the reasons are in [adr/0001](adr/0001-shared-database-multitenancy.md). In short:

- One shared database; every index starts with `tenant_id` (`src/db/index-rules.md`).
- Every repository method takes `tenantId` first.
- A tenant's database is found in one place, so a large tenant can move to its own later.
- Row-level security is added later as a second lock.
- Measure early: `src/db/seeds/benchmark.ts` fills 50 made-up shops so speed is known before it matters.

## Plans and limits

`subscriptions` says what a plan allows (users, products, features). The `plan-limit` middleware refuses an action past the limit, and `billing` moves a shop between plans. The platform owner's screens (`platform` module) use `platform-only`, a separate permission from a shop's admin.

## Offline selling

A counter must keep selling when the internet is gone. The React app keeps unsent sales in the browser (`shared/offline/`: local database, queue, sync engine, service worker). Each sale carries an idempotency key, and the `idempotency` middleware and `sync` module save a sale sent twice only once. Stock and money are always computed on the server from the sales that arrive.

## React app

```text
apps/web/src/
  main.tsx  app.tsx   entry and the routes
  shell/              the frame on every screen: sidebar, top bar, menu data (sidebar) and all-menus (every entry of the Menu Dashboard, each with its icon), layout
  features/           one folder per feature: pages, components, API calls, tests
  shared/             ui kit (button, field, card, data table, toast, modal), lib
  styles/             tokens.css, base.css, ui.css, shell.css, one css file per feature
  test/               test setup
```

Features built so far: `dashboard` (Dashboard and Menu Dashboard; the figures come from the sales and purchase summaries, items and clients, and the pinned favourites are kept in the browser), `items` (11 screens), `clients` (4), `purchase` (6), `sales` (10), and `trade`, the invoice parts that Purchase and Sales share (`trade-api.ts`, the entry strip, the list of rows, the totals, the saved-document lists). Every screen asks the API: each feature has an `*-api.ts` file that turns the DTOs (money in poisha) into what the screens use (taka), and the server pages and searches the lists. The totals shown while an invoice is typed are only a preview; the server works them out again and moves the stock and the money. A menu entry whose screen is not built opens `NotBuiltPage`. `reports` (`/reports`) is the Reports Dashboard and one screen that draws every report from a definition (`report-defs.ts`): it reads the existing list routes page by page (at most 2,000 rows, and says so when there are more), adds up the columns, and prints them. A report whose data has no entry screen yet is shown as "Later". `employee` (Employee, Salary Setting, Salary Payment, Attendance, Wages Item, Honorarium and SR Commission all use the API now; `employees-store.ts` gives the other screens the employees), `bank` (Bank, Check and Assets all use the API), `security` (Branch Information uses the API; the Help Center is static) and `accounts` (Income, Expense, Item Wise and Others Bill use the API; Cash Count is a read-only report over them, nothing is saved there) are screens built on the API. `others`'s Utility (Transfer, Quotation, Chalan, Damage), Discount Card (Coupon, Gift Card), Target Settings, Installment, Warranty, Monthly Bill, Vehicle, Mobile Banking and Cylinder all use the API now. Each is built from the shared record kit (`shared/ui/record-form`, `record-list`, `lines-form`, `report-picker`, `stat-card`); only the Help Center stays static. Each feature holds every collection in one `*-data.ts` file, so giving a screen its API means changing that file and nothing else. A `Collection` adds `reload()` for a change made outside the usual add/update/remove (a batch create, several rows sharing one server-made ID). A feature does not import another feature's internals: it uses what the other's `index.ts` exports (for example `clientsApi`, `ClientPicker`); shared pieces move to `shared/`. A drop-down whose names the shop keeps ends with "+ Create new" (`Select`'s `onCreate`), which opens a small box on the same screen, so what is already typed stays. `shared/lib/list-options-store.ts` joins the built-in names with the shop's own. Offline selling will live in `shared/offline/`.

Screens come from the design pictures; `FEATURES.md` lists every screen, and what is only a placeholder is called out in the screen (a toast says "not in the design").

## File names

kebab-case, a dot and the role before the extension:

`product.service.ts`, `product.repository.ts`, `product.controller.ts`, `product.routes.ts`, `product.schema.ts`, `product.mapper.ts`, `product.dto.ts`, `product.service.test.ts`.

Classes and React components are PascalCase (`ProductService`, `ProductCard`); a component's file is `product-card.tsx`, a hook's is `use-products.ts`, a page's is `product-list.page.tsx`.

## Running it locally

```bash
docker compose up -d --wait          # PostgreSQL
cp apps/api/.env.example apps/api/.env   # then put a 32+ character JWT_SECRET in it
npm run db:migrate
npm run dev:api                      # http://localhost:4000
npm run dev:web                      # http://localhost:5173, passes /api to the API
```

Open `/register` to make a shop, then add items, a supplier and a customer. A password needs at least 4 characters.

## Checks

```bash
npm run lint -w @easypos/api    # typecheck + the layer rules (dependency-cruiser)
npm run test -w @easypos/api    # unit tests, and integration tests on a real PostgreSQL
npm run typecheck -w @easypos/web && npm run test -w @easypos/web   # the web app
```

The integration tests use the `easypos_test` database from `docker-compose.yml` (port 5433) and empty its tables between tests. TypeScript is on version 6, because dependency-cruiser cannot read 7.0 and would silently check nothing.

## Sign-in

- Sign-in takes the shop code, an identifier (email, or a custom login ID, see below) and password. Passwords are hashed with scrypt (built into Node, nothing to compile on the hosting).
- The access token (15 minutes) holds the user, the shop and the role. It is checked without a query. A blocked user is stopped when the token is next renewed.
- A refresh token (30 days) works once and is stored only as a hash. Showing a used one again ends every session of that person.
- Every error leaves as `{ error: { code, message, details } }`. A wrong shop, email or password all give the same answer.

## Account security

- `PATCH /auth/me/password` changes the signed-in person's own password; it needs the current password and fails with 400 if it is wrong.
- A person can also set a custom login ID to sign in with instead of their email: `PUT /auth/me/login-id` (needs the current password to confirm), `DELETE /auth/me/login-id`. It is unique per shop, not across shops — the same ID is free again for someone in a different shop, the same rule email already follows.
- `Account Security` (`/security/change-password`) is the one screen for both: a password form, and a "Setup Custom Login ID" modal.

## Project Settings

- `GET/PUT /settings/project-settings` reads and saves one JSON document, kept like Branch Information and the label design: a row in the generic `settings` table under its own key, so no migration was needed. `GET` needs `settings.read`, `PUT` needs `settings.write` (owner only — a manager may view but not change it).
- The DTO (`ProjectSettingsDto`, in `packages/shared`) covers only what the reference design's General tab shows: the System Behaviour toggles and the Working Hours pair. Nothing reads these flags yet to change its own behaviour; the screen just saves and shows them, the same scope decision already made for Mobile Banking's settings.
- The other six tabs shown in the design (Tracking, Pricing & Paper, Invoice Display, Banner & Note, Auto Coupon, Language) have no reference image yet; their buttons are visible but only show a "not in the design" toast, like the topbar's own unspecified drop-downs.

## Software Updates

- `GET /software-updates` lists release notes; `GET /software-updates/summary` gives the total/read/unread counts; `POST /software-updates/:id/read` and `POST /software-updates/read-all` mark them read. Every signed-in person may use all four, whatever their role — it is informational, not shop data.
- The notes themselves (`software_updates`) are one global table, the same for every shop, seeded once by a migration (`drizzle/0031_silky_blue_marvel.sql`) from this project's own real commit history, not invented sample text. Whether a shop has read an entry is kept, like Project Settings, as one row in `settings` under its own key (`software-update-reads`) — no second per-tenant table was needed for a single growing list of numbers.

## Reports: the remaining report cards

- The Reports Dashboard's card list (`apps/web/src/features/reports/cards.ts`) already named every report shown in the design, including ones with no entry in `REPORTS` yet (those show "will come after" instead of opening). This pass filled in 18 of the missing ones: Client Payment, Client Receive, Shop Visit, Salary Payment, Attendance, Employee Salary Settings, Bank, Pending Cheque, Asset, Warranty, Others Bill, Item Wise Income, Item Wise Expense, Income, Expense, Quotation, Chalan, Honorarium and Cash Transfer.
- Each one reads straight from the API that screen's own entry form already uses (no new backend code) and reuses the same `ReportDef`/`ReportPage` machinery as every report before it: one flat, searchable, printable table, not the many named "variants" the reference images show as a picked radio option — the existing reports already simplified the same way, so this kept that precedent rather than building a 29-variant picker panel.
- A handful of list endpoints (salary payments, attendance, salary settings, pending cheques, assets, others bills, item-wise income/expense, vouchers, utility docs, honoraria, cash transfers) have no `from`/`to` filter on the server, so their report reads every row once and narrows it to the chosen range in the browser — `reports-data.ts`'s `dated()` helper. A very long, unfiltered history is still capped at `ROW_LIMIT` first, same as every other report.
- **Cashbook Report** (combining cash and bank movement from several modules into one ledger) was left out on purpose: unlike the rest, it has no single existing API to read from — it would need new aggregation work, not just a new `ReportDef`. Its card still shows "will come after".
- Scope was dropped only once: the design's branch-wise variants read `fromBranch`/`toBranch` as free text on the Cash Transfer and Quotation/Chalan documents, not a real branch entity, so no multi-branch work was needed to cover them.
