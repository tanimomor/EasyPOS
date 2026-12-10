CREATE TABLE "warranties" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"seq" integer NOT NULL,
	"wid" text NOT NULL,
	"date" text NOT NULL,
	"client_code" text DEFAULT '' NOT NULL,
	"customer" text DEFAULT 'Cash' NOT NULL,
	"mobile" text DEFAULT '' NOT NULL,
	"address" text DEFAULT '' NOT NULL,
	"product_id" uuid NOT NULL,
	"serial" text NOT NULL,
	"new_serial" text DEFAULT '' NOT NULL,
	"problem" text DEFAULT '' NOT NULL,
	"status" text DEFAULT 'Pending' NOT NULL,
	"supplier" text DEFAULT '' NOT NULL,
	"supplier_mobile" text DEFAULT '' NOT NULL,
	"supplier_address" text DEFAULT '' NOT NULL,
	"transport" text DEFAULT '' NOT NULL,
	"sent_date" text DEFAULT '' NOT NULL,
	"return_date" text DEFAULT '' NOT NULL,
	"return_status" text DEFAULT '' NOT NULL,
	"supplier_cost" bigint DEFAULT 0 NOT NULL,
	"delivered_date" text DEFAULT '' NOT NULL,
	"total" bigint DEFAULT 0 NOT NULL,
	"paid" bigint DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "warranties" ADD CONSTRAINT "warranties_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "warranties" ADD CONSTRAINT "warranties_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "warranties_tenant_status_idx" ON "warranties" USING btree ("tenant_id","status");--> statement-breakpoint
CREATE INDEX "warranties_tenant_date_idx" ON "warranties" USING btree ("tenant_id","date");