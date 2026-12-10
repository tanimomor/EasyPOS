CREATE TABLE "vehicle_collections" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"date" text NOT NULL,
	"vehicle_id" uuid NOT NULL,
	"driver_id" uuid,
	"status" text DEFAULT 'Worked' NOT NULL,
	"deposit" bigint DEFAULT 0 NOT NULL,
	"expense" bigint DEFAULT 0 NOT NULL,
	"deposited" boolean DEFAULT false NOT NULL,
	"remark" text DEFAULT '' NOT NULL,
	"photo" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "vehicle_downtimes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"vehicle_id" uuid NOT NULL,
	"from" text NOT NULL,
	"restarted" text DEFAULT '' NOT NULL,
	"type" text DEFAULT 'Full Day' NOT NULL,
	"reason" text NOT NULL,
	"loss" bigint DEFAULT 0 NOT NULL,
	"note" text DEFAULT '' NOT NULL,
	"photo" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "drivers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"name" text NOT NULL,
	"mobile" text DEFAULT '' NOT NULL,
	"nid" text DEFAULT '' NOT NULL,
	"status" text DEFAULT 'Active' NOT NULL,
	"license_no" text DEFAULT '' NOT NULL,
	"license_expiry" text DEFAULT '' NOT NULL,
	"join_date" text DEFAULT '' NOT NULL,
	"deposit" bigint DEFAULT 0 NOT NULL,
	"address" text DEFAULT '' NOT NULL,
	"guarantor" text DEFAULT '' NOT NULL,
	"guarantor_mobile" text DEFAULT '' NOT NULL,
	"note" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "vehicle_service_expenses" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"seq" integer NOT NULL,
	"voucher" text NOT NULL,
	"date" text NOT NULL,
	"vehicle_id" uuid NOT NULL,
	"type" text NOT NULL,
	"amount" bigint NOT NULL,
	"paid_by" text DEFAULT 'Owner' NOT NULL,
	"pay_status" text DEFAULT 'Paid' NOT NULL,
	"downtime_id" uuid,
	"mechanic" text DEFAULT '' NOT NULL,
	"bill_no" text DEFAULT '' NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"photo" text DEFAULT '' NOT NULL,
	"entry_by" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "vehicles" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"number" text NOT NULL,
	"model" text DEFAULT '' NOT NULL,
	"daily_target" bigint DEFAULT 0 NOT NULL,
	"status" text DEFAULT 'Active' NOT NULL,
	"purchase_date" text DEFAULT '' NOT NULL,
	"purchase_price" bigint DEFAULT 0 NOT NULL,
	"note" text DEFAULT '' NOT NULL,
	"photo" text DEFAULT '' NOT NULL,
	"document" text DEFAULT '' NOT NULL,
	"driver_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "vehicle_collections" ADD CONSTRAINT "vehicle_collections_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vehicle_collections" ADD CONSTRAINT "vehicle_collections_vehicle_id_vehicles_id_fk" FOREIGN KEY ("vehicle_id") REFERENCES "public"."vehicles"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vehicle_collections" ADD CONSTRAINT "vehicle_collections_driver_id_drivers_id_fk" FOREIGN KEY ("driver_id") REFERENCES "public"."drivers"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vehicle_downtimes" ADD CONSTRAINT "vehicle_downtimes_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vehicle_downtimes" ADD CONSTRAINT "vehicle_downtimes_vehicle_id_vehicles_id_fk" FOREIGN KEY ("vehicle_id") REFERENCES "public"."vehicles"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "drivers" ADD CONSTRAINT "drivers_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vehicle_service_expenses" ADD CONSTRAINT "vehicle_service_expenses_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vehicle_service_expenses" ADD CONSTRAINT "vehicle_service_expenses_vehicle_id_vehicles_id_fk" FOREIGN KEY ("vehicle_id") REFERENCES "public"."vehicles"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vehicle_service_expenses" ADD CONSTRAINT "vehicle_service_expenses_downtime_id_vehicle_downtimes_id_fk" FOREIGN KEY ("downtime_id") REFERENCES "public"."vehicle_downtimes"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vehicles" ADD CONSTRAINT "vehicles_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vehicles" ADD CONSTRAINT "vehicles_driver_id_drivers_id_fk" FOREIGN KEY ("driver_id") REFERENCES "public"."drivers"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "vehicle_collections_tenant_date_idx" ON "vehicle_collections" USING btree ("tenant_id","date");--> statement-breakpoint
CREATE INDEX "vehicle_collections_tenant_vehicle_idx" ON "vehicle_collections" USING btree ("tenant_id","vehicle_id");--> statement-breakpoint
CREATE INDEX "vehicle_downtimes_tenant_from_idx" ON "vehicle_downtimes" USING btree ("tenant_id","from");--> statement-breakpoint
CREATE INDEX "drivers_tenant_created_idx" ON "drivers" USING btree ("tenant_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "vehicle_service_expenses_tenant_seq_uq" ON "vehicle_service_expenses" USING btree ("tenant_id","seq");--> statement-breakpoint
CREATE INDEX "vehicle_service_expenses_tenant_date_idx" ON "vehicle_service_expenses" USING btree ("tenant_id","date");--> statement-breakpoint
CREATE UNIQUE INDEX "vehicles_tenant_number_uq" ON "vehicles" USING btree ("tenant_id","number");--> statement-breakpoint
CREATE INDEX "vehicles_tenant_created_idx" ON "vehicles" USING btree ("tenant_id","created_at");