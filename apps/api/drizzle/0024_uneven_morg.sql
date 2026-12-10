CREATE TABLE "cylinder_tests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"seq" integer NOT NULL,
	"cert" text NOT NULL,
	"ref_no" text DEFAULT '' NOT NULL,
	"date" text NOT NULL,
	"serial" text DEFAULT '' NOT NULL,
	"owner" text DEFAULT '' NOT NULL,
	"owner_phone" text DEFAULT '' NOT NULL,
	"cylinder_no" text DEFAULT '' NOT NULL,
	"size" text DEFAULT '' NOT NULL,
	"vehicle_no" text DEFAULT '' NOT NULL,
	"pressure" integer DEFAULT 0 NOT NULL,
	"seconds" integer DEFAULT 0 NOT NULL,
	"pe_limit" bigint DEFAULT 0 NOT NULL,
	"actual" integer NOT NULL,
	"total_exp" bigint,
	"perm_exp" bigint,
	"elastic" bigint,
	"percent" bigint,
	"result" text DEFAULT 'PASS' NOT NULL,
	"next" text DEFAULT '' NOT NULL,
	"steam" boolean DEFAULT true NOT NULL,
	"remark" text DEFAULT '' NOT NULL,
	"tested_by" text DEFAULT '' NOT NULL,
	"approved_by" text DEFAULT '' NOT NULL,
	"scan" text DEFAULT '' NOT NULL,
	"entry_by" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "cylinder_tests" ADD CONSTRAINT "cylinder_tests_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "cylinder_tests_tenant_seq_uq" ON "cylinder_tests" USING btree ("tenant_id","seq");--> statement-breakpoint
CREATE INDEX "cylinder_tests_tenant_date_idx" ON "cylinder_tests" USING btree ("tenant_id","date");