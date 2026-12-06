-- Add avatarUrl to User for teacher/staff profile pictures
ALTER TABLE "User"
  ADD COLUMN IF NOT EXISTS "avatarUrl" TEXT;
