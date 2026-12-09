CREATE TABLE "asset_disposals" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"seq" integer NOT NULL,
	"invoice" text NOT NULL,
	"date" text NOT NULL,
	"asset_id" uuid NOT NULL,
	"type" text NOT NULL,
	"buyer" text DEFAULT '' NOT NULL,
	"receive_mode" text DEFAULT 'Cash' NOT NULL,
	"book_value" bigint NOT NULL,
	"amount" bigint NOT NULL,
	"gain" bigint NOT NULL,
	"remarks" text DEFAULT '' NOT NULL,
	"entry_by" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "asset_maintenance" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"seq" integer NOT NULL,
	"invoice" text NOT NULL,
	"date" text NOT NULL,
	"asset_id" uuid NOT NULL,
	"vendor" text DEFAULT '' NOT NULL,
	"work" text NOT NULL,
	"pay_mode" text DEFAULT 'Cash' NOT NULL,
	"amount" bigint NOT NULL,
	"remarks" text DEFAULT '' NOT NULL,
	"entry_by" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "assets" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"seq" integer NOT NULL,
	"code" text NOT NULL,
	"invoice" text NOT NULL,
	"name" text NOT NULL,
	"category" text DEFAULT '' NOT NULL,
	"qty" integer DEFAULT 1 NOT NULL,
	"brand" text DEFAULT '' NOT NULL,
	"serial" text DEFAULT '' NOT NULL,
	"purchase_date" text NOT NULL,
	"responsible" text DEFAULT '' NOT NULL,
	"location" text DEFAULT '' NOT NULL,
	"pay_mode" text DEFAULT 'Cash' NOT NULL,
	"cost" bigint NOT NULL,
	"depreciation" integer DEFAULT 0 NOT NULL,
	"salvage" bigint DEFAULT 0 NOT NULL,
	"remarks" text DEFAULT '' NOT NULL,
	"photo" text DEFAULT '' NOT NULL,
	"document" text DEFAULT '' NOT NULL,
	"status" text DEFAULT 'Active' NOT NULL,
	"entry_by" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "asset_disposals" ADD CONSTRAINT "asset_disposals_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "asset_disposals" ADD CONSTRAINT "asset_disposals_asset_id_assets_id_fk" FOREIGN KEY ("asset_id") REFERENCES "public"."assets"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "asset_maintenance" ADD CONSTRAINT "asset_maintenance_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "asset_maintenance" ADD CONSTRAINT "asset_maintenance_asset_id_assets_id_fk" FOREIGN KEY ("asset_id") REFERENCES "public"."assets"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "assets" ADD CONSTRAINT "assets_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "asset_disposals_tenant_seq_uq" ON "asset_disposals" USING btree ("tenant_id","seq");--> statement-breakpoint
CREATE INDEX "asset_disposals_tenant_date_idx" ON "asset_disposals" USING btree ("tenant_id","date");--> statement-breakpoint
CREATE UNIQUE INDEX "asset_maintenance_tenant_seq_uq" ON "asset_maintenance" USING btree ("tenant_id","seq");--> statement-breakpoint
CREATE INDEX "asset_maintenance_tenant_date_idx" ON "asset_maintenance" USING btree ("tenant_id","date");--> statement-breakpoint
CREATE UNIQUE INDEX "assets_tenant_seq_uq" ON "assets" USING btree ("tenant_id","seq");--> statement-breakpoint
CREATE INDEX "assets_tenant_created_idx" ON "assets" USING btree ("tenant_id","created_at");