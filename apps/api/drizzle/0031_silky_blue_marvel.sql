CREATE TABLE "software_updates" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"number" integer NOT NULL,
	"priority" text DEFAULT 'Normal' NOT NULL,
	"title" text NOT NULL,
	"body" text NOT NULL,
	"published_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX "software_updates_number_uq" ON "software_updates" USING btree ("number");--> statement-breakpoint
CREATE INDEX "software_updates_published_idx" ON "software_updates" USING btree ("published_at");--> statement-breakpoint
-- The release notes below are real commits from this project's own history, not sample text.
INSERT INTO "software_updates" ("number", "priority", "title", "body", "published_at") VALUES
(1, 'High', 'Items, Clients, Purchase and Sales', 'The first screens: add and browse items, clients, purchases and sales, plus a point of sale.', '2026-12-07 18:06:25+06'),
(2, 'Normal', 'Dashboard and reports', 'A Dashboard, a Menu Dashboard and a Reports Dashboard with ten reports, so a shop can see its numbers at a glance.', '2026-12-07 22:00:14+06'),
(3, 'Normal', 'Items, Client, Purchase and Sales connected to the API', 'These screens now read and write real data instead of sample rows.', '2026-12-08 03:45:08+06'),
(4, 'High', 'Employee, Bank, Assets and Accounts', 'New Employee, HR Dashboard, Bank, Assets and Accounts screens, plus Branch Information and the Help Center.', '2026-12-09 22:00:05+06'),
(5, 'Normal', 'Client Payment, Client Receive, Shop Visit and Stock Audit', 'Record money coming from and going to a client, a visit to the shop, and a stock count.', '2026-12-09 22:34:18+06'),
(6, 'High', 'Employee, Shop Visit, Stock Audit, Bank and Accounts go live', 'Real APIs behind Employee, Shop Visit, Stock Audit, Branch Information, Bank, Pending Check, Asset and Accounts screens.', '2026-12-10 03:12:00+06'),
(7, 'Normal', 'Transfer, Quotation, Chalan, Damage, Coupon, Gift Card and Target Settings', 'New utility documents, promotions and sales targets, each with its own screen.', '2026-12-10 21:51:16+06'),
(8, 'Normal', 'Installment, Warranty, Monthly Bill and Vehicle Management', 'New screens for installment plans, warranties, recurring bills and vehicle collections.', '2026-12-10 22:29:26+06'),
(9, 'Normal', 'Mobile Banking and Cylinder Test', 'Track mobile banking float and cylinder gas tests.', '2026-12-11 02:57:13+06'),
(10, 'High', 'Payroll: Salary, Attendance and Honorarium', 'Pay staff, record attendance and honoraria, all from one Payroll API.', '2026-12-11 06:25:44+06'),
(11, 'Normal', 'A calculator on every screen', 'A draggable calculator, opened from the topbar or the sidebar.', '2026-12-11 06:25:49+06'),
(12, 'Normal', 'Account Security', 'Change your own password, or sign in with a custom login ID instead of your email.', '2026-12-11 06:48:32+06'),
(13, 'Normal', 'Sorol Note, Task and Reminder', 'Quick notes with pin, archive and trash; tasks you can assign to an employee; reminders that work out their own weekday.', '2026-12-11 07:13:08+06'),
(14, 'Normal', 'Support Ticket and a quick-add shortcut grid', 'Raise a support ticket with photo attachments, and jump straight to any "add new" screen from the topbar''s Add button.', '2026-12-11 07:47:06+06'),
(15, 'Normal', 'Project Settings', 'Turn branch-wide features on or off, and set the shop''s working hours.', '2026-12-11 07:54:54+06');