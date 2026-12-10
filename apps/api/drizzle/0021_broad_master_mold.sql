CREATE TABLE "bill_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"seq" integer NOT NULL,
	"code" text NOT NULL,
	"name" text NOT NULL,
	"price" bigint DEFAULT 0 NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"entry_by" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "bill_settings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"date" text NOT NULL,
	"month" text NOT NULL,
	"customer" text NOT NULL,
	"total" bigint NOT NULL,
	"discount_pct" integer,
	"discount_amt" bigint DEFAULT 0 NOT NULL,
	"tax_pct" integer,
	"tax_amt" bigint DEFAULT 0 NOT NULL,
	"net" bigint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "billings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"seq" integer NOT NULL,
	"bill_no" text NOT NULL,
	"date" text NOT NULL,
	"client_name" text NOT NULL,
	"mobile" text DEFAULT '' NOT NULL,
	"address" text DEFAULT '' NOT NULL,
	"employee" text DEFAULT '' NOT NULL,
	"remarks" text DEFAULT '' NOT NULL,
	"recurring" boolean DEFAULT false NOT NULL,
	"discount_pct" integer,
	"discount_amt" bigint DEFAULT 0 NOT NULL,
	"tax_pct" integer,
	"tax_amt" bigint DEFAULT 0 NOT NULL,
	"qty" integer NOT NULL,
	"total" bigint NOT NULL,
	"net" bigint NOT NULL,
	"lines" jsonb NOT NULL,
	"entry_by" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "bill_items" ADD CONSTRAINT "bill_items_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bill_settings" ADD CONSTRAINT "bill_settings_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "billings" ADD CONSTRAINT "billings_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "bill_items_tenant_seq_uq" ON "bill_items" USING btree ("tenant_id","seq");--> statement-breakpoint
CREATE INDEX "bill_items_tenant_created_idx" ON "bill_items" USING btree ("tenant_id","created_at");--> statement-breakpoint
CREATE INDEX "bill_settings_tenant_created_idx" ON "bill_settings" USING btree ("tenant_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "billings_tenant_seq_uq" ON "billings" USING btree ("tenant_id","seq");--> statement-breakpoint
CREATE INDEX "billings_tenant_date_idx" ON "billings" USING btree ("tenant_id","date");