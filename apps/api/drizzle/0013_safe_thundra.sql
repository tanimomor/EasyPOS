CREATE TABLE "check_entries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"direction" text NOT NULL,
	"seq" integer NOT NULL,
	"voucher" text NOT NULL,
	"date" text NOT NULL,
	"client_code" text DEFAULT '' NOT NULL,
	"name" text NOT NULL,
	"address" text DEFAULT '' NOT NULL,
	"mobile" text DEFAULT '' NOT NULL,
	"check_no" text DEFAULT '' NOT NULL,
	"balance" bigint DEFAULT 0 NOT NULL,
	"mode" text DEFAULT 'Cash' NOT NULL,
	"bank_id" uuid,
	"bank_name" text DEFAULT '' NOT NULL,
	"amount" bigint NOT NULL,
	"note" text DEFAULT '' NOT NULL,
	"entry_by" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "pending_checks" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"seq" integer NOT NULL,
	"voucher" text NOT NULL,
	"date" text NOT NULL,
	"name" text NOT NULL,
	"mobile" text DEFAULT '' NOT NULL,
	"check_no" text NOT NULL,
	"issue_date" text NOT NULL,
	"type" text DEFAULT 'Receive' NOT NULL,
	"amount" bigint NOT NULL,
	"entry_by" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "check_entries" ADD CONSTRAINT "check_entries_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "check_entries" ADD CONSTRAINT "check_entries_bank_id_bank_accounts_id_fk" FOREIGN KEY ("bank_id") REFERENCES "public"."bank_accounts"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pending_checks" ADD CONSTRAINT "pending_checks_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "check_entries_tenant_dir_seq_uq" ON "check_entries" USING btree ("tenant_id","direction","seq");--> statement-breakpoint
CREATE INDEX "check_entries_tenant_dir_date_idx" ON "check_entries" USING btree ("tenant_id","direction","date");--> statement-breakpoint
CREATE UNIQUE INDEX "pending_checks_tenant_seq_uq" ON "pending_checks" USING btree ("tenant_id","seq");--> statement-breakpoint
CREATE INDEX "pending_checks_tenant_date_idx" ON "pending_checks" USING btree ("tenant_id","date");