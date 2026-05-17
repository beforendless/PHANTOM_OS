-- Phase 8: profile, preferences (non-destructive additive + displayName nullable)

DO $$ BEGIN
  CREATE TYPE "ProfilePresence" AS ENUM ('ONLINE', 'IDLE', 'DND', 'INVISIBLE');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
ALTER TABLE "User" ALTER COLUMN "displayName" DROP NOT NULL;

ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "bio" TEXT;

ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "customStatus" TEXT;

ALTER TABLE "User"
  ADD COLUMN IF NOT EXISTS "presence_status" "ProfilePresence" NOT NULL DEFAULT 'ONLINE';

ALTER TABLE "User"
  ADD COLUMN IF NOT EXISTS "appearance_theme" VARCHAR(24) NOT NULL DEFAULT 'dark';

ALTER TABLE "User"
  ADD COLUMN IF NOT EXISTS "accent_color" VARCHAR(24) NOT NULL DEFAULT 'violet';

ALTER TABLE "User"
  ADD COLUMN IF NOT EXISTS "reduced_motion" BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE "User"
  ADD COLUMN IF NOT EXISTS "compact_ui" BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "notification_settings" JSONB;

ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "privacy_settings" JSONB;

ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "audio_settings" JSONB;
