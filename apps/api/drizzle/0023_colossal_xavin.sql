CREATE TABLE "mb_entries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"seq" integer NOT NULL,
	"invoice" text NOT NULL,
	"at" text NOT NULL,
	"type" text NOT NULL,
	"service_id" uuid,
	"service" text DEFAULT '' NOT NULL,
	"party" text DEFAULT '' NOT NULL,
	"amount" bigint NOT NULL,
	"profit" bigint DEFAULT 0 NOT NULL,
	"cash" bigint DEFAULT 0 NOT NULL,
	"service_delta" bigint DEFAULT 0 NOT NULL,
	"due" bigint DEFAULT 0 NOT NULL,
	"ref_no" text DEFAULT '' NOT NULL,
	"note" text DEFAULT '' NOT NULL,
	"entry_by" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "mb_people" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"name" text NOT NULL,
	"mobile" text DEFAULT '' NOT NULL,
	"kind" text NOT NULL,
	"amount" bigint DEFAULT 0 NOT NULL,
	"last_entry" text DEFAULT '' NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "mb_services" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"name" text NOT NULL,
	"type" text DEFAULT 'Mobile Banking' NOT NULL,
	"number" text DEFAULT '' NOT NULL,
	"opening" bigint DEFAULT 0 NOT NULL,
	"opening_date" text DEFAULT '' NOT NULL,
	"order" integer DEFAULT 0 NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "mb_entries" ADD CONSTRAINT "mb_entries_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mb_entries" ADD CONSTRAINT "mb_entries_service_id_mb_services_id_fk" FOREIGN KEY ("service_id") REFERENCES "public"."mb_services"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mb_people" ADD CONSTRAINT "mb_people_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mb_services" ADD CONSTRAINT "mb_services_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "mb_entries_tenant_seq_uq" ON "mb_entries" USING btree ("tenant_id","seq");--> statement-breakpoint
CREATE INDEX "mb_entries_tenant_at_idx" ON "mb_entries" USING btree ("tenant_id","at");--> statement-breakpoint
CREATE INDEX "mb_people_tenant_kind_idx" ON "mb_people" USING btree ("tenant_id","kind");--> statement-breakpoint
CREATE INDEX "mb_services_tenant_order_idx" ON "mb_services" USING btree ("tenant_id","order");