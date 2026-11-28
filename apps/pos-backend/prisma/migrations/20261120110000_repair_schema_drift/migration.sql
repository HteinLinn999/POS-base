
-- =========================================================
-- Repair Schema Drift
-- Preserve existing POS data
-- =========================================================

-- 1. Add missing UserRole enum values
ALTER TYPE "UserRole" ADD VALUE IF NOT EXISTS 'MANAGER';
ALTER TYPE "UserRole" ADD VALUE IF NOT EXISTS 'STOCK_KEEPER';

-- 2. Add Branch.isActive
ALTER TABLE "Branch"
ADD COLUMN IF NOT EXISTS "isActive" BOOLEAN NOT NULL DEFAULT true;

-- 3. Add Order.idempotencyKey
ALTER TABLE "Order"
ADD COLUMN IF NOT EXISTS "idempotencyKey" TEXT;

-- Unique index for idempotency key
CREATE UNIQUE INDEX IF NOT EXISTS "Order_idempotencyKey_key"
ON "Order"("idempotencyKey");

-- 4. Create BranchHistoryAction enum
DO $$
BEGIN
    CREATE TYPE "BranchHistoryAction" AS ENUM (
        'CREATE',
        'UPDATE',
        'DEACTIVATE',
        'REACTIVATE'
    );
EXCEPTION
    WHEN duplicate_object THEN NULL;
END $$;

-- 5. Create BranchHistory table
CREATE TABLE IF NOT EXISTS "branch_histories" (
    "id" TEXT NOT NULL,
    "branchId" TEXT NOT NULL,
    "changedById" TEXT,
    "action" "BranchHistoryAction" NOT NULL,
    "oldData" JSONB,
    "newData" JSONB,
    "reason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "branch_histories_pkey" PRIMARY KEY ("id")
);

-- 6. Create BranchHistory indexes
CREATE INDEX IF NOT EXISTS "branch_histories_branchId_createdAt_idx"
ON "branch_histories"("branchId", "createdAt");

CREATE INDEX IF NOT EXISTS "branch_histories_changedById_idx"
ON "branch_histories"("changedById");

-- 7. BranchHistory foreign keys
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conname = 'branch_histories_branchId_fkey'
    ) THEN
        ALTER TABLE "branch_histories"
        ADD CONSTRAINT "branch_histories_branchId_fkey"
        FOREIGN KEY ("branchId")
        REFERENCES "Branch"("id")
        ON DELETE RESTRICT
        ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conname = 'branch_histories_changedById_fkey'
    ) THEN
        ALTER TABLE "branch_histories"
        ADD CONSTRAINT "branch_histories_changedById_fkey"
        FOREIGN KEY ("changedById")
        REFERENCES "User"("id")
        ON DELETE SET NULL
        ON UPDATE CASCADE;
    END IF;
END $$;

-- 8. Change cashier foreign keys from CASCADE to RESTRICT

ALTER TABLE "Order"
DROP CONSTRAINT IF EXISTS "Order_cashierId_fkey";

ALTER TABLE "Order"
ADD CONSTRAINT "Order_cashierId_fkey"
FOREIGN KEY ("cashierId")
REFERENCES "User"("id")
ON DELETE RESTRICT
ON UPDATE CASCADE;

ALTER TABLE "Sale"
DROP CONSTRAINT IF EXISTS "Sale_cashierId_fkey";

ALTER TABLE "Sale"
ADD CONSTRAINT "Sale_cashierId_fkey"
FOREIGN KEY ("cashierId")
REFERENCES "User"("id")
ON DELETE RESTRICT
ON UPDATE CASCADE;

ALTER TABLE "ShiftReport"
DROP CONSTRAINT IF EXISTS "ShiftReport_cashierId_fkey";

ALTER TABLE "ShiftReport"
ADD CONSTRAINT "ShiftReport_cashierId_fkey"
FOREIGN KEY ("cashierId")
REFERENCES "User"("id")
ON DELETE RESTRICT
ON UPDATE CASCADE;