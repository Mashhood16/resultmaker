-- Replace Stripe columns with Pakistan-ready billing fields and BillingPayment table
ALTER TABLE "School"
  DROP COLUMN IF EXISTS "stripeCustomerId",
  DROP COLUMN IF EXISTS "stripeSubscriptionId",
  ADD COLUMN IF NOT EXISTS "billingProvider" TEXT,
  ADD COLUMN IF NOT EXISTS "paymentReference" TEXT;

CREATE TABLE IF NOT EXISTS "BillingPayment" (
  "id" TEXT NOT NULL,
  "schoolId" TEXT NOT NULL,
  "planTier" TEXT NOT NULL,
  "amountPkr" INTEGER NOT NULL,
  "method" TEXT NOT NULL,
  "reference" TEXT,
  "proofNote" TEXT,
  "status" TEXT NOT NULL DEFAULT 'PENDING',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "BillingPayment_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "BillingPayment_schoolId_createdAt_idx" ON "BillingPayment"("schoolId", "createdAt");
CREATE INDEX IF NOT EXISTS "BillingPayment_status_createdAt_idx" ON "BillingPayment"("status", "createdAt");

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'BillingPayment_schoolId_fkey'
  ) THEN
    ALTER TABLE "BillingPayment"
      ADD CONSTRAINT "BillingPayment_schoolId_fkey"
      FOREIGN KEY ("schoolId") REFERENCES "School"("id")
      ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;
