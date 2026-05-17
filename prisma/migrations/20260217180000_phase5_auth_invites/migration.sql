-- CreateEnum
CREATE TYPE "UserAccountStatus" AS ENUM ('ACTIVE', 'SUSPENDED');

-- AlterTable User: username + status; email nullable
ALTER TABLE "User" ADD COLUMN "username" TEXT;
ALTER TABLE "User" ADD COLUMN "status" "UserAccountStatus" NOT NULL DEFAULT 'ACTIVE';

UPDATE "User"
SET "username" = substring(
    regexp_replace(
      lower(split_part(COALESCE("email", CAST("id" AS text)), '@', 1)),
      '[^a-z0-9._-]',
      '_',
      'g'
    ) || '_' || right(replace(cast("id" AS text), '-', ''), 12),
    1,
    120
);

ALTER TABLE "User" ALTER COLUMN "username" SET NOT NULL;

CREATE UNIQUE INDEX "User_username_key" ON "User"("username");

ALTER TABLE "User" ALTER COLUMN "email" DROP NOT NULL;

ALTER TABLE "InviteCode" RENAME COLUMN "uses" TO "currentUses";
ALTER TABLE "InviteCode" ADD COLUMN "revoked" BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE "Session" ADD COLUMN "ipAddr" TEXT;
