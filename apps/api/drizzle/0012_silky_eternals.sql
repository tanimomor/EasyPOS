CREATE TABLE "bank_accounts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"type" text DEFAULT 'Bank/Card' NOT NULL,
	"group" text DEFAULT '' NOT NULL,
	"account_name" text NOT NULL,
	"account_no" text NOT NULL,
	"address" text DEFAULT '' NOT NULL,
	"known_person" text DEFAULT '' NOT NULL,
	"designation" text DEFAULT '' NOT NULL,
	"mobile" text DEFAULT '' NOT NULL,
	"opening" bigint DEFAULT 0 NOT NULL,
	"is_default" boolean DEFAULT false NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"entry_by" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "bank_entries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"direction" text NOT NULL,
	"seq" integer NOT NULL,
	"invoice_no" text NOT NULL,
	"date" text NOT NULL,
	"bank_id" uuid NOT NULL,
	"bank_name" text NOT NULL,
	"account_no" text NOT NULL,
	"address" text DEFAULT '' NOT NULL,
	"pay_mode" text NOT NULL,
	"amount" bigint NOT NULL,
	"remarks" text DEFAULT '' NOT NULL,
	"charge_type" text DEFAULT '' NOT NULL,
	"entry_by" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "bank_accounts" ADD CONSTRAINT "bank_accounts_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bank_entries" ADD CONSTRAINT "bank_entries_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bank_entries" ADD CONSTRAINT "bank_entries_bank_id_bank_accounts_id_fk" FOREIGN KEY ("bank_id") REFERENCES "public"."bank_accounts"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "bank_accounts_tenant_created_idx" ON "bank_accounts" USING btree ("tenant_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "bank_entries_tenant_dir_seq_uq" ON "bank_entries" USING btree ("tenant_id","direction","seq");--> statement-breakpoint
CREATE INDEX "bank_entries_tenant_dir_date_idx" ON "bank_entries" USING btree ("tenant_id","direction","date");--> statement-breakpoint
CREATE INDEX "bank_entries_tenant_bank_idx" ON "bank_entries" USING btree ("tenant_id","bank_id");