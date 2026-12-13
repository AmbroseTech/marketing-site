DO $$ BEGIN
  CREATE TYPE "FeatureFlagMode" AS ENUM ('OFF', 'ON', 'ADMINS_ONLY', 'ALLOWLIST');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS "FeatureFlag" (
  "key" TEXT NOT NULL,
  "label" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "enabled" BOOLEAN NOT NULL DEFAULT false,
  "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "FeatureFlag_pkey" PRIMARY KEY ("key")
);

ALTER TABLE "FeatureFlag"
  ADD COLUMN IF NOT EXISTS "mode" "FeatureFlagMode" NOT NULL DEFAULT 'OFF',
  ADD COLUMN IF NOT EXISTS "allowlist_emails" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN IF NOT EXISTS "coming_soon" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "updated_by" TEXT;

UPDATE "FeatureFlag" SET "mode" = CASE WHEN "enabled" THEN 'ON'::"FeatureFlagMode" ELSE 'OFF'::"FeatureFlagMode" END;

INSERT INTO "FeatureFlag" ("key", "label", "description", "enabled", "mode", "updated_at") VALUES
  ('chat', 'Chat', 'Messaging for people connected through a listing, application, or offer.', false, 'OFF', CURRENT_TIMESTAMP),
  ('chat_attachments', 'Chat attachments', 'File uploads and previews in chat. Requires Chat.', false, 'OFF', CURRENT_TIMESTAMP),
  ('chat_voice_notes', 'Chat voice notes', 'Voice-note recording and playback. Requires Chat.', false, 'OFF', CURRENT_TIMESTAMP),
  ('calls_audio', 'Audio calls', 'One-to-one audio calls. Requires Chat.', false, 'OFF', CURRENT_TIMESTAMP),
  ('calls_video', 'Video calls', 'One-to-one video calls and screen share. Requires Audio calls.', false, 'OFF', CURRENT_TIMESTAMP),
  ('push_notifications', 'Push notifications', 'Web Push for messages and calls. Requires Chat.', false, 'OFF', CURRENT_TIMESTAMP)
ON CONFLICT ("key") DO NOTHING;

CREATE TABLE IF NOT EXISTS "FeatureInterest" (
  "id" TEXT NOT NULL,
  "flag_key" TEXT NOT NULL,
  "user_email" TEXT NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "FeatureInterest_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "FeatureInterest_flag_key_user_email_key" ON "FeatureInterest"("flag_key", "user_email");
CREATE INDEX IF NOT EXISTS "FeatureInterest_flag_key_created_at_idx" ON "FeatureInterest"("flag_key", "created_at");
DO $$ BEGIN
  ALTER TABLE "FeatureInterest" ADD CONSTRAINT "FeatureInterest_flag_key_fkey" FOREIGN KEY ("flag_key") REFERENCES "FeatureFlag"("key") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;
