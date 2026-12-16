LOCK TABLE "organizations", "members", "invites" IN ACCESS EXCLUSIVE MODE;
--> statement-breakpoint
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM "members" m JOIN "organizations" o ON o."id" = m."org_id"
    WHERE m."role" = 'owner' AND m."user_id" <> o."owner_id"
  ) THEN
    RAISE EXCEPTION 'Resolve noncanonical owner memberships before migrating role_enum';
  END IF;
  IF EXISTS (SELECT 1 FROM "invites" WHERE "role" = 'owner') THEN
    RAISE EXCEPTION 'Resolve pending and historical owner invites before migrating role_enum';
  END IF;
END $$;
--> statement-breakpoint
INSERT INTO "members" ("id", "user_id", "org_id", "role")
SELECT gen_random_uuid(), "owner_id", "id", 'admin' FROM "organizations"
ON CONFLICT ("user_id", "org_id") DO UPDATE SET "role" = 'admin'
WHERE "members"."role" <> 'admin';
--> statement-breakpoint
ALTER TABLE "invites" ALTER COLUMN "role" DROP DEFAULT;
--> statement-breakpoint
ALTER TABLE "members" ALTER COLUMN "role" DROP DEFAULT;
--> statement-breakpoint
ALTER TYPE "public"."role_enum" RENAME TO "role_enum_legacy";
--> statement-breakpoint
CREATE TYPE "public"."role_enum" AS ENUM ('admin', 'member', 'billing');
--> statement-breakpoint
ALTER TABLE "invites" ALTER COLUMN "role" TYPE "public"."role_enum" USING ("role"::text::"public"."role_enum");
--> statement-breakpoint
ALTER TABLE "members" ALTER COLUMN "role" TYPE "public"."role_enum" USING ("role"::text::"public"."role_enum");
--> statement-breakpoint
DROP TYPE "public"."role_enum_legacy";
--> statement-breakpoint
ALTER TABLE "invites" ALTER COLUMN "role" SET DEFAULT 'member';
--> statement-breakpoint
ALTER TABLE "members" ALTER COLUMN "role" SET DEFAULT 'member';
--> statement-breakpoint
ALTER TABLE "organizations" DROP CONSTRAINT "organizations_owner_id_users_id_fk";
--> statement-breakpoint
ALTER TABLE "organizations" ADD CONSTRAINT "organizations_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE RESTRICT;
--> statement-breakpoint
ALTER TABLE "organizations" ADD COLUMN "owner_membership_role" "public"."role_enum" GENERATED ALWAYS AS ('admin'::public.role_enum) STORED NOT NULL;
--> statement-breakpoint
ALTER TABLE "members" ADD CONSTRAINT "members_org_user_role_unique" UNIQUE ("org_id", "user_id", "role");
--> statement-breakpoint
ALTER TABLE "organizations" ADD CONSTRAINT "organizations_owner_admin_membership_fk"
  FOREIGN KEY ("id", "owner_id", "owner_membership_role")
  REFERENCES "public"."members" ("org_id", "user_id", "role")
  DEFERRABLE INITIALLY DEFERRED;
