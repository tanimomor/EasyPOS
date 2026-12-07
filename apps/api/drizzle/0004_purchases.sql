CREATE TABLE "purchase_lines" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"position" integer NOT NULL,
	"code" text NOT NULL,
	"name" text NOT NULL,
	"unit" text DEFAULT '' NOT NULL,
	"category" text DEFAULT '' NOT NULL,
	"qty" integer NOT NULL,
	"damage_qty" integer DEFAULT 0 NOT NULL,
	"price" bigint DEFAULT 0 NOT NULL,
	"discount" bigint DEFAULT 0 NOT NULL,
	"billing_price" bigint DEFAULT 0 NOT NULL,
	"retail_price" bigint DEFAULT 0 NOT NULL,
	"wholesale_price" bigint DEFAULT 0 NOT NULL,
	"note" text DEFAULT '' NOT NULL,
	"document_id" uuid NOT NULL,
	"product_id" uuid NOT NULL
);
--> statement-breakpoint
CREATE TABLE "purchases" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"seq" integer NOT NULL,
	"invoice_no" text NOT NULL,
	"date" text NOT NULL,
	"time" text NOT NULL,
	"client_code" text DEFAULT '' NOT NULL,
	"client_name" text NOT NULL,
	"address" text DEFAULT '' NOT NULL,
	"mobile" text DEFAULT '' NOT NULL,
	"remarks" text DEFAULT '' NOT NULL,
	"transport" bigint DEFAULT 0 NOT NULL,
	"others" bigint DEFAULT 0 NOT NULL,
	"discount" bigint DEFAULT 0 NOT NULL,
	"cash" bigint DEFAULT 0 NOT NULL,
	"total" bigint DEFAULT 0 NOT NULL,
	"billing_total" bigint DEFAULT 0 NOT NULL,
	"net" bigint DEFAULT 0 NOT NULL,
	"due" bigint DEFAULT 0 NOT NULL,
	"status" text NOT NULL,
	"order_id" uuid,
	"order_qty" integer DEFAULT 0 NOT NULL,
	"ref_id" uuid,
	"employee" text DEFAULT '' NOT NULL,
	"pay_mode" text DEFAULT 'Cash' NOT NULL,
	"delivered" boolean DEFAULT false NOT NULL,
	"entry_by" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"kind" text NOT NULL,
	"client_id" uuid
);
--> statement-breakpoint
ALTER TABLE "purchase_lines" ADD CONSTRAINT "purchase_lines_document_id_purchases_id_fk" FOREIGN KEY ("document_id") REFERENCES "public"."purchases"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchase_lines" ADD CONSTRAINT "purchase_lines_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchases" ADD CONSTRAINT "purchases_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchases" ADD CONSTRAINT "purchases_client_id_clients_id_fk" FOREIGN KEY ("client_id") REFERENCES "public"."clients"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "purchase_lines_tenant_document_idx" ON "purchase_lines" USING btree ("tenant_id","document_id");--> statement-breakpoint
CREATE UNIQUE INDEX "purchases_tenant_kind_seq_uq" ON "purchases" USING btree ("tenant_id","kind","seq");--> statement-breakpoint
CREATE INDEX "purchases_tenant_kind_date_idx" ON "purchases" USING btree ("tenant_id","kind","date");