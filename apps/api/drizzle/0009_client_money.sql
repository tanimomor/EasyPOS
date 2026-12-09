CREATE TABLE "client_money" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"direction" text NOT NULL,
	"seq" integer NOT NULL,
	"invoice_no" text NOT NULL,
	"date" text NOT NULL,
	"client_id" uuid NOT NULL,
	"client_code" text NOT NULL,
	"client_name" text NOT NULL,
	"mobile" text DEFAULT '' NOT NULL,
	"pay_mode" text NOT NULL,
	"amount" bigint NOT NULL,
	"discount" bigint DEFAULT 0 NOT NULL,
	"remarks" text DEFAULT '' NOT NULL,
	"sms" boolean DEFAULT false NOT NULL,
	"entry_by" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "client_money" ADD CONSTRAINT "client_money_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "client_money" ADD CONSTRAINT "client_money_client_id_clients_id_fk" FOREIGN KEY ("client_id") REFERENCES "public"."clients"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "client_money_tenant_dir_seq_uq" ON "client_money" USING btree ("tenant_id","direction","seq");--> statement-breakpoint
CREATE INDEX "client_money_tenant_dir_date_idx" ON "client_money" USING btree ("tenant_id","direction","date");--> statement-breakpoint
CREATE INDEX "client_money_tenant_client_idx" ON "client_money" USING btree ("tenant_id","client_id");