DROP INDEX "item_groups_tenant_kind_name_uq";--> statement-breakpoint
ALTER TABLE "item_groups" ADD COLUMN "parent_id" uuid;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "subcategory_id" uuid;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "supplier_id" uuid;--> statement-breakpoint
ALTER TABLE "item_groups" ADD CONSTRAINT "item_groups_parent_id_item_groups_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."item_groups"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_subcategory_id_item_groups_id_fk" FOREIGN KEY ("subcategory_id") REFERENCES "public"."item_groups"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_supplier_id_item_groups_id_fk" FOREIGN KEY ("supplier_id") REFERENCES "public"."item_groups"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "item_groups_tenant_kind_name_uq" ON "item_groups" USING btree ("tenant_id","kind",coalesce("parent_id", '00000000-0000-0000-0000-000000000000'),lower("name"));