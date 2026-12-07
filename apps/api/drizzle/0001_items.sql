CREATE TABLE "discounts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"ref_no" text NOT NULL,
	"from_date" text NOT NULL,
	"to_date" text NOT NULL,
	"type" text NOT NULL,
	"product_id" uuid NOT NULL,
	"percent_hundredths" integer NOT NULL,
	"amount" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "imeis" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"serial" text NOT NULL,
	"product_id" uuid NOT NULL,
	"is_used" boolean DEFAULT false NOT NULL,
	"purchase_invoice" text DEFAULT '' NOT NULL,
	"purchase_return" text DEFAULT '' NOT NULL,
	"sales_invoice" text DEFAULT '' NOT NULL,
	"sales_return" text DEFAULT '' NOT NULL,
	"damage_invoice" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "item_groups" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"kind" text NOT NULL,
	"name" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "barcode_changes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"product_id" uuid NOT NULL,
	"item_name" text NOT NULL,
	"first_code" text NOT NULL,
	"previous_code" text NOT NULL,
	"new_code" text NOT NULL,
	"entry_by" text NOT NULL,
	"branch" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "products" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"code" text NOT NULL,
	"name" text NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"category_id" uuid NOT NULL,
	"department_id" uuid NOT NULL,
	"company_id" uuid NOT NULL,
	"unit_id" uuid NOT NULL,
	"purchase_price" integer NOT NULL,
	"sales_price" integer NOT NULL,
	"wholesale_price" integer NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"expire_date" boolean DEFAULT false NOT NULL,
	"box_or_pack" boolean DEFAULT false NOT NULL,
	"warranty" boolean DEFAULT false NOT NULL,
	"non_count_stock" boolean DEFAULT false NOT NULL,
	"imei" boolean DEFAULT false NOT NULL,
	"yard" boolean DEFAULT false NOT NULL,
	"vehicle" boolean DEFAULT false NOT NULL,
	"color" boolean DEFAULT false NOT NULL,
	"entry_by" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "settings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"key" text NOT NULL,
	"value" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "stock_movements" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"product_id" uuid NOT NULL,
	"quantity" integer NOT NULL,
	"reason" text NOT NULL,
	"ref" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "item_transfers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"invoice_no" text NOT NULL,
	"date" text NOT NULL,
	"remarks" text DEFAULT '' NOT NULL,
	"from_product_id" uuid NOT NULL,
	"to_product_id" uuid NOT NULL,
	"out_qty" integer NOT NULL,
	"out_price" integer NOT NULL,
	"in_qty" integer NOT NULL,
	"in_price" integer NOT NULL,
	"entry_by" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "discounts" ADD CONSTRAINT "discounts_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "discounts" ADD CONSTRAINT "discounts_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "imeis" ADD CONSTRAINT "imeis_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "imeis" ADD CONSTRAINT "imeis_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "item_groups" ADD CONSTRAINT "item_groups_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "barcode_changes" ADD CONSTRAINT "barcode_changes_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "barcode_changes" ADD CONSTRAINT "barcode_changes_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_category_id_item_groups_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."item_groups"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_department_id_item_groups_id_fk" FOREIGN KEY ("department_id") REFERENCES "public"."item_groups"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_company_id_item_groups_id_fk" FOREIGN KEY ("company_id") REFERENCES "public"."item_groups"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_unit_id_item_groups_id_fk" FOREIGN KEY ("unit_id") REFERENCES "public"."item_groups"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "settings" ADD CONSTRAINT "settings_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stock_movements" ADD CONSTRAINT "stock_movements_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stock_movements" ADD CONSTRAINT "stock_movements_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "item_transfers" ADD CONSTRAINT "item_transfers_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "item_transfers" ADD CONSTRAINT "item_transfers_from_product_id_products_id_fk" FOREIGN KEY ("from_product_id") REFERENCES "public"."products"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "item_transfers" ADD CONSTRAINT "item_transfers_to_product_id_products_id_fk" FOREIGN KEY ("to_product_id") REFERENCES "public"."products"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "discounts_tenant_ref_uq" ON "discounts" USING btree ("tenant_id","ref_no");--> statement-breakpoint
CREATE INDEX "discounts_tenant_created_idx" ON "discounts" USING btree ("tenant_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "imeis_tenant_serial_uq" ON "imeis" USING btree ("tenant_id","serial");--> statement-breakpoint
CREATE INDEX "imeis_tenant_created_idx" ON "imeis" USING btree ("tenant_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "item_groups_tenant_kind_name_uq" ON "item_groups" USING btree ("tenant_id","kind",lower("name"));--> statement-breakpoint
CREATE INDEX "item_groups_tenant_kind_created_idx" ON "item_groups" USING btree ("tenant_id","kind","created_at");--> statement-breakpoint
CREATE INDEX "barcode_changes_tenant_created_idx" ON "barcode_changes" USING btree ("tenant_id","created_at");--> statement-breakpoint
CREATE INDEX "barcode_changes_tenant_product_idx" ON "barcode_changes" USING btree ("tenant_id","product_id");--> statement-breakpoint
CREATE UNIQUE INDEX "products_tenant_code_uq" ON "products" USING btree ("tenant_id",lower("code"));--> statement-breakpoint
CREATE INDEX "products_tenant_created_idx" ON "products" USING btree ("tenant_id","created_at");--> statement-breakpoint
CREATE INDEX "products_tenant_name_idx" ON "products" USING btree ("tenant_id","name");--> statement-breakpoint
CREATE INDEX "products_tenant_category_idx" ON "products" USING btree ("tenant_id","category_id");--> statement-breakpoint
CREATE UNIQUE INDEX "settings_tenant_key_uq" ON "settings" USING btree ("tenant_id","key");--> statement-breakpoint
CREATE INDEX "settings_tenant_created_idx" ON "settings" USING btree ("tenant_id","created_at");--> statement-breakpoint
CREATE INDEX "stock_movements_tenant_product_idx" ON "stock_movements" USING btree ("tenant_id","product_id");--> statement-breakpoint
CREATE INDEX "stock_movements_tenant_created_idx" ON "stock_movements" USING btree ("tenant_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "item_transfers_tenant_invoice_uq" ON "item_transfers" USING btree ("tenant_id","invoice_no");--> statement-breakpoint
CREATE INDEX "item_transfers_tenant_created_idx" ON "item_transfers" USING btree ("tenant_id","created_at");