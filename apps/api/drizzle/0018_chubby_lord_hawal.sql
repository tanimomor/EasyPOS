CREATE TABLE "targets" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"type" text DEFAULT 'Employee' NOT NULL,
	"reference" text NOT NULL,
	"ref_code" text DEFAULT '' NOT NULL,
	"period" text DEFAULT 'Monthly' NOT NULL,
	"start" text NOT NULL,
	"end" text NOT NULL,
	"target" bigint NOT NULL,
	"achieved" bigint DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "targets" ADD CONSTRAINT "targets_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "targets_tenant_created_idx" ON "targets" USING btree ("tenant_id","created_at");