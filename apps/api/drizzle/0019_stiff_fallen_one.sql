CREATE TABLE "installments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"seq" integer NOT NULL,
	"installment_id" text NOT NULL,
	"invoice" text NOT NULL,
	"client_name" text DEFAULT '' NOT NULL,
	"mobile" text DEFAULT '' NOT NULL,
	"total" bigint DEFAULT 0 NOT NULL,
	"down" bigint DEFAULT 0 NOT NULL,
	"type" text NOT NULL,
	"date" text NOT NULL,
	"amount" bigint NOT NULL,
	"count" integer NOT NULL,
	"paid" integer DEFAULT 0 NOT NULL,
	"reminder" boolean DEFAULT false NOT NULL,
	"complete" boolean DEFAULT false NOT NULL,
	"ended_by" text DEFAULT '' NOT NULL,
	"ended_date" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "installments" ADD CONSTRAINT "installments_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "installments_tenant_seq_uq" ON "installments" USING btree ("tenant_id","seq");--> statement-breakpoint
CREATE INDEX "installments_tenant_date_idx" ON "installments" USING btree ("tenant_id","date");