CREATE TABLE "list_options" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"kind" text NOT NULL,
	"parent" text DEFAULT '' NOT NULL,
	"name" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "list_options" ADD CONSTRAINT "list_options_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "list_options_tenant_name_uq" ON "list_options" USING btree ("tenant_id","kind","parent",lower("name"));--> statement-breakpoint
CREATE INDEX "list_options_tenant_created_idx" ON "list_options" USING btree ("tenant_id","created_at");