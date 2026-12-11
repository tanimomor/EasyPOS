CREATE TABLE "reminders" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"seq" integer NOT NULL,
	"invoice_no" text NOT NULL,
	"date" text NOT NULL,
	"reminder_type" text DEFAULT 'Once' NOT NULL,
	"type" text DEFAULT '' NOT NULL,
	"name" text DEFAULT '' NOT NULL,
	"mobile" text DEFAULT '' NOT NULL,
	"address" text DEFAULT '' NOT NULL,
	"amount" bigint DEFAULT 0 NOT NULL,
	"remarks" text NOT NULL,
	"finished" boolean DEFAULT false NOT NULL,
	"entry_by" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "reminders" ADD CONSTRAINT "reminders_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "reminders_tenant_seq_uq" ON "reminders" USING btree ("tenant_id","seq");--> statement-breakpoint
CREATE INDEX "reminders_tenant_date_idx" ON "reminders" USING btree ("tenant_id","date");