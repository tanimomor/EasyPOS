CREATE TABLE "account_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"item_id" integer NOT NULL,
	"name" text NOT NULL,
	"type" text NOT NULL,
	"group" text DEFAULT '' NOT NULL,
	"opening" bigint DEFAULT 0 NOT NULL,
	"amount" bigint DEFAULT 0 NOT NULL,
	"remind_days" text DEFAULT '' NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"auto" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "account_vouchers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"direction" text NOT NULL,
	"seq" integer NOT NULL,
	"invoice" text NOT NULL,
	"date" text NOT NULL,
	"invoice_type" text DEFAULT '' NOT NULL,
	"pay_type" text DEFAULT 'Cash' NOT NULL,
	"bank_name" text DEFAULT '' NOT NULL,
	"note" text DEFAULT '' NOT NULL,
	"cash" bigint DEFAULT 0 NOT NULL,
	"total" bigint NOT NULL,
	"item_names" text NOT NULL,
	"lines" jsonb NOT NULL,
	"entry_by" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "cash_adjustments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"seq" integer NOT NULL,
	"invoice" text NOT NULL,
	"date" text NOT NULL,
	"short" bigint DEFAULT 0 NOT NULL,
	"excess" bigint DEFAULT 0 NOT NULL,
	"employee_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "cash_transfers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"seq" integer NOT NULL,
	"invoice" text NOT NULL,
	"date" text NOT NULL,
	"from_branch" text NOT NULL,
	"to_branch" text NOT NULL,
	"amount" bigint NOT NULL,
	"entry_by" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "item_wise_entries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"direction" text NOT NULL,
	"seq" integer NOT NULL,
	"invoice" text NOT NULL,
	"date" text NOT NULL,
	"client_code" text DEFAULT '' NOT NULL,
	"client_name" text NOT NULL,
	"address" text DEFAULT '' NOT NULL,
	"mobile" text DEFAULT '' NOT NULL,
	"item_code" text DEFAULT '' NOT NULL,
	"item_name" text DEFAULT '' NOT NULL,
	"mode" text DEFAULT 'Cash' NOT NULL,
	"amount" bigint NOT NULL,
	"discount" bigint DEFAULT 0 NOT NULL,
	"profit" boolean DEFAULT false NOT NULL,
	"remarks" text DEFAULT '' NOT NULL,
	"entry_by" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "other_bills" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"seq" integer NOT NULL,
	"invoice" text NOT NULL,
	"date" text NOT NULL,
	"name" text DEFAULT '' NOT NULL,
	"address" text DEFAULT '' NOT NULL,
	"mobile" text DEFAULT '' NOT NULL,
	"remarks" text DEFAULT '' NOT NULL,
	"cash" bigint DEFAULT 0 NOT NULL,
	"total" bigint NOT NULL,
	"due" bigint NOT NULL,
	"lines" jsonb NOT NULL,
	"entry_by" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "account_items" ADD CONSTRAINT "account_items_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "account_vouchers" ADD CONSTRAINT "account_vouchers_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cash_adjustments" ADD CONSTRAINT "cash_adjustments_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cash_adjustments" ADD CONSTRAINT "cash_adjustments_employee_id_employees_id_fk" FOREIGN KEY ("employee_id") REFERENCES "public"."employees"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cash_transfers" ADD CONSTRAINT "cash_transfers_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "item_wise_entries" ADD CONSTRAINT "item_wise_entries_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "other_bills" ADD CONSTRAINT "other_bills_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "account_items_tenant_item_id_uq" ON "account_items" USING btree ("tenant_id","item_id");--> statement-breakpoint
CREATE INDEX "account_items_tenant_created_idx" ON "account_items" USING btree ("tenant_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "account_vouchers_tenant_dir_seq_uq" ON "account_vouchers" USING btree ("tenant_id","direction","seq");--> statement-breakpoint
CREATE INDEX "account_vouchers_tenant_dir_date_idx" ON "account_vouchers" USING btree ("tenant_id","direction","date");--> statement-breakpoint
CREATE UNIQUE INDEX "cash_adjustments_tenant_seq_uq" ON "cash_adjustments" USING btree ("tenant_id","seq");--> statement-breakpoint
CREATE INDEX "cash_adjustments_tenant_date_idx" ON "cash_adjustments" USING btree ("tenant_id","date");--> statement-breakpoint
CREATE UNIQUE INDEX "cash_transfers_tenant_seq_uq" ON "cash_transfers" USING btree ("tenant_id","seq");--> statement-breakpoint
CREATE INDEX "cash_transfers_tenant_date_idx" ON "cash_transfers" USING btree ("tenant_id","date");--> statement-breakpoint
CREATE UNIQUE INDEX "item_wise_tenant_dir_seq_uq" ON "item_wise_entries" USING btree ("tenant_id","direction","seq");--> statement-breakpoint
CREATE INDEX "item_wise_tenant_dir_date_idx" ON "item_wise_entries" USING btree ("tenant_id","direction","date");--> statement-breakpoint
CREATE UNIQUE INDEX "other_bills_tenant_seq_uq" ON "other_bills" USING btree ("tenant_id","seq");--> statement-breakpoint
CREATE INDEX "other_bills_tenant_date_idx" ON "other_bills" USING btree ("tenant_id","date");