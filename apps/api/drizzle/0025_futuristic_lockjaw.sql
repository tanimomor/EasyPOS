CREATE TABLE "attendance" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"date" text NOT NULL,
	"marks" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "honoraria" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"seq" integer NOT NULL,
	"invoice" text NOT NULL,
	"date" text NOT NULL,
	"employee_id" uuid,
	"employee_name" text DEFAULT '' NOT NULL,
	"remarks" text DEFAULT '' NOT NULL,
	"lines" jsonb NOT NULL,
	"total" bigint NOT NULL,
	"entry_by" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "salary_payments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"seq" integer NOT NULL,
	"invoice" text NOT NULL,
	"date" text NOT NULL,
	"employee_id" uuid,
	"employee_name" text DEFAULT '' NOT NULL,
	"mobile" text DEFAULT '' NOT NULL,
	"address" text DEFAULT '' NOT NULL,
	"amount" bigint NOT NULL,
	"pay_mode" text DEFAULT 'Cash' NOT NULL,
	"note" text DEFAULT '' NOT NULL,
	"sms" boolean DEFAULT false NOT NULL,
	"entry_by" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "salary_settings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"date" text NOT NULL,
	"month" text DEFAULT '' NOT NULL,
	"setting_type" text DEFAULT '' NOT NULL,
	"employee_type" text DEFAULT '' NOT NULL,
	"employee_id" uuid,
	"employee_name" text DEFAULT '' NOT NULL,
	"designation" text DEFAULT '' NOT NULL,
	"basic" bigint DEFAULT 0 NOT NULL,
	"over_time" integer DEFAULT 0 NOT NULL,
	"over_time_amount" bigint DEFAULT 0 NOT NULL,
	"total_salary" bigint NOT NULL,
	"absent" integer DEFAULT 0 NOT NULL,
	"absent_amount" bigint DEFAULT 0 NOT NULL,
	"grand_total" bigint NOT NULL,
	"all" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sr_commissions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"period" text NOT NULL,
	"employee" text NOT NULL,
	"net_total" bigint DEFAULT 0 NOT NULL,
	"percent" integer DEFAULT 0 NOT NULL,
	"amount" bigint DEFAULT 0 NOT NULL,
	"date" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "wages_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"seq" integer NOT NULL,
	"code" text NOT NULL,
	"name" text NOT NULL,
	"price" bigint DEFAULT 0 NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"entry_by" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "attendance" ADD CONSTRAINT "attendance_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "honoraria" ADD CONSTRAINT "honoraria_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "honoraria" ADD CONSTRAINT "honoraria_employee_id_employees_id_fk" FOREIGN KEY ("employee_id") REFERENCES "public"."employees"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "salary_payments" ADD CONSTRAINT "salary_payments_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "salary_payments" ADD CONSTRAINT "salary_payments_employee_id_employees_id_fk" FOREIGN KEY ("employee_id") REFERENCES "public"."employees"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "salary_settings" ADD CONSTRAINT "salary_settings_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "salary_settings" ADD CONSTRAINT "salary_settings_employee_id_employees_id_fk" FOREIGN KEY ("employee_id") REFERENCES "public"."employees"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sr_commissions" ADD CONSTRAINT "sr_commissions_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wages_items" ADD CONSTRAINT "wages_items_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "attendance_tenant_date_uq" ON "attendance" USING btree ("tenant_id","date");--> statement-breakpoint
CREATE UNIQUE INDEX "honoraria_tenant_seq_uq" ON "honoraria" USING btree ("tenant_id","seq");--> statement-breakpoint
CREATE INDEX "honoraria_tenant_date_idx" ON "honoraria" USING btree ("tenant_id","date");--> statement-breakpoint
CREATE UNIQUE INDEX "salary_payments_tenant_seq_uq" ON "salary_payments" USING btree ("tenant_id","seq");--> statement-breakpoint
CREATE INDEX "salary_payments_tenant_date_idx" ON "salary_payments" USING btree ("tenant_id","date");--> statement-breakpoint
CREATE INDEX "salary_settings_tenant_created_idx" ON "salary_settings" USING btree ("tenant_id","created_at");--> statement-breakpoint
CREATE INDEX "sr_commissions_tenant_date_idx" ON "sr_commissions" USING btree ("tenant_id","date");--> statement-breakpoint
CREATE UNIQUE INDEX "wages_items_tenant_seq_uq" ON "wages_items" USING btree ("tenant_id","seq");--> statement-breakpoint
CREATE INDEX "wages_items_tenant_created_idx" ON "wages_items" USING btree ("tenant_id","created_at");