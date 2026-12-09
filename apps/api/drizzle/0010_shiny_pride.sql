CREATE TABLE "shop_visits" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"visit_date" text NOT NULL,
	"client_type" text DEFAULT 'Client' NOT NULL,
	"client_code" text DEFAULT '' NOT NULL,
	"name" text NOT NULL,
	"mobile" text DEFAULT '' NOT NULL,
	"address" text DEFAULT '' NOT NULL,
	"visited_by" text DEFAULT '' NOT NULL,
	"follow_up" text DEFAULT '' NOT NULL,
	"purpose" text DEFAULT '' NOT NULL,
	"remarks" text DEFAULT '' NOT NULL,
	"entry_by" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "shop_visits" ADD CONSTRAINT "shop_visits_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "shop_visits_tenant_date_idx" ON "shop_visits" USING btree ("tenant_id","visit_date");--> statement-breakpoint
CREATE INDEX "shop_visits_tenant_created_idx" ON "shop_visits" USING btree ("tenant_id","created_at");