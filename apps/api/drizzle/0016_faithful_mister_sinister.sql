CREATE TABLE "utility_docs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"kind" text NOT NULL,
	"seq" integer NOT NULL,
	"invoice" text NOT NULL,
	"date" text NOT NULL,
	"from_branch" text DEFAULT '' NOT NULL,
	"to_branch" text DEFAULT '' NOT NULL,
	"client_code" text DEFAULT '' NOT NULL,
	"client_name" text DEFAULT 'Cash' NOT NULL,
	"mobile" text DEFAULT '' NOT NULL,
	"address" text DEFAULT '' NOT NULL,
	"damage_type" text DEFAULT '' NOT NULL,
	"remarks" text DEFAULT '' NOT NULL,
	"transport" bigint DEFAULT 0 NOT NULL,
	"others" bigint DEFAULT 0 NOT NULL,
	"discount_pct" integer,
	"discount_amt" bigint DEFAULT 0 NOT NULL,
	"cash" bigint DEFAULT 0 NOT NULL,
	"cash_auto" boolean DEFAULT false NOT NULL,
	"total" bigint NOT NULL,
	"net" bigint NOT NULL,
	"due" bigint NOT NULL,
	"item_count" integer NOT NULL,
	"total_qty" integer NOT NULL,
	"lines" jsonb NOT NULL,
	"entry_by" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "utility_docs" ADD CONSTRAINT "utility_docs_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "utility_docs_tenant_kind_seq_uq" ON "utility_docs" USING btree ("tenant_id","kind","seq");--> statement-breakpoint
CREATE INDEX "utility_docs_tenant_kind_date_idx" ON "utility_docs" USING btree ("tenant_id","kind","date");