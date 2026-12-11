ALTER TABLE "users" ADD COLUMN "custom_login_id" text;--> statement-breakpoint
CREATE UNIQUE INDEX "users_tenant_login_id_uq" ON "users" USING btree ("tenant_id","custom_login_id");