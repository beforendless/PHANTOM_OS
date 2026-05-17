ALTER TYPE "FriendshipStatus" ADD VALUE IF NOT EXISTS 'DECLINED';

ALTER TABLE "Notification" ADD COLUMN IF NOT EXISTS "title" TEXT;

ALTER TABLE "Notification" ADD COLUMN IF NOT EXISTS "content" TEXT;

ALTER TABLE "Notification" ADD COLUMN IF NOT EXISTS "actorId" TEXT;

ALTER TABLE "Notification" ADD COLUMN IF NOT EXISTS "targetId" TEXT;

DO $$
BEGIN
  ALTER TABLE ONLY "Notification"
    ADD CONSTRAINT "Notification_actorId_fkey"
    FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  IF to_regclass('public."Friendship"') IS NOT NULL THEN
    ALTER TABLE ONLY "Friendship" ADD COLUMN IF NOT EXISTS "updatedAt" TIMESTAMP(3);
    UPDATE "Friendship" SET "updatedAt" = COALESCE("updatedAt", "createdAt");
    ALTER TABLE ONLY "Friendship"
      ALTER COLUMN "updatedAt" SET DEFAULT CURRENT_TIMESTAMP,
      ALTER COLUMN "updatedAt" SET NOT NULL;

    IF EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'Friendship' AND column_name = 'userId'
    ) THEN
      ALTER TABLE ONLY "Friendship" DROP CONSTRAINT IF EXISTS "Friendship_userId_friendId_key";
      ALTER TABLE ONLY "Friendship" DROP CONSTRAINT IF EXISTS "Friendship_userId_fkey";
      ALTER TABLE ONLY "Friendship" DROP CONSTRAINT IF EXISTS "Friendship_friendId_fkey";
      ALTER TABLE ONLY "Friendship" RENAME COLUMN "userId" TO "requesterId";
      ALTER TABLE ONLY "Friendship" RENAME COLUMN "friendId" TO "receiverId";
    END IF;

    BEGIN
      ALTER TABLE ONLY "Friendship"
        ADD CONSTRAINT "Friendship_requesterId_receiverId_key" UNIQUE ("requesterId", "receiverId");
    EXCEPTION WHEN duplicate_object THEN NULL;
    END;

    BEGIN
      ALTER TABLE ONLY "Friendship"
        ADD CONSTRAINT "Friendship_requesterId_fkey"
        FOREIGN KEY ("requesterId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    EXCEPTION WHEN duplicate_object THEN NULL;
    END;

    BEGIN
      ALTER TABLE ONLY "Friendship"
        ADD CONSTRAINT "Friendship_receiverId_fkey"
        FOREIGN KEY ("receiverId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    EXCEPTION WHEN duplicate_object THEN NULL;
    END;

    CREATE INDEX IF NOT EXISTS "Friendship_receiverId_idx" ON "Friendship"("receiverId");
    CREATE INDEX IF NOT EXISTS "Friendship_requesterId_idx" ON "Friendship"("requesterId");
  END IF;
END $$;

DO $$
BEGIN
  IF to_regclass('public."Activity"') IS NOT NULL THEN
    IF EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'Activity' AND column_name = 'kind'
    ) THEN
      ALTER TABLE ONLY "Activity" RENAME COLUMN "kind" TO "type";
    END IF;

    ALTER TABLE ONLY "Activity"
      ADD COLUMN IF NOT EXISTS "status" TEXT DEFAULT 'ACTIVE',
      ALTER COLUMN "status" SET NOT NULL;

    ALTER TABLE ONLY "Activity"
      ADD COLUMN IF NOT EXISTS "updatedAt" TIMESTAMP(3);

    UPDATE ONLY "Activity" SET "updatedAt" = COALESCE("updatedAt", "createdAt");

    ALTER TABLE ONLY "Activity"
      ALTER COLUMN "updatedAt" SET NOT NULL;

    DELETE FROM "Activity" AS a USING "Activity" AS b
      WHERE a."userId" = b."userId" AND a."createdAt" < b."createdAt";

    ALTER TABLE ONLY "Activity" DROP CONSTRAINT IF EXISTS "Activity_userId_key";

    BEGIN
      ALTER TABLE ONLY "Activity" ADD CONSTRAINT "Activity_userId_key" UNIQUE ("userId");
    EXCEPTION WHEN duplicate_object THEN NULL;
    END;
  END IF;
END $$;
