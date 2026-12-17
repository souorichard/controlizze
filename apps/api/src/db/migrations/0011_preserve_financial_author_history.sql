ALTER TABLE "recurrences" DROP CONSTRAINT "recurrences_owner_id_users_id_fk";
--> statement-breakpoint
ALTER TABLE "transactions" DROP CONSTRAINT "transactions_owner_id_users_id_fk";
--> statement-breakpoint
ALTER TABLE "recurrences" ALTER COLUMN "owner_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "transactions" ALTER COLUMN "owner_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "recurrences" ADD CONSTRAINT "recurrences_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "recurrences_owner_id_idx" ON "recurrences" USING btree ("owner_id") WHERE "recurrences"."owner_id" is not null;--> statement-breakpoint
CREATE INDEX "transactions_owner_id_idx" ON "transactions" USING btree ("owner_id") WHERE "transactions"."owner_id" is not null;