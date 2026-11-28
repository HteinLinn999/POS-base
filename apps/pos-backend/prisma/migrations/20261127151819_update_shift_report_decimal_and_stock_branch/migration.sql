-- AlterTable
ALTER TABLE "ShiftReport" ALTER COLUMN "openingCash" SET DATA TYPE DECIMAL(18,2),
ALTER COLUMN "expectedCash" SET DATA TYPE DECIMAL(18,2),
ALTER COLUMN "actualCash" SET DATA TYPE DECIMAL(18,2),
ALTER COLUMN "difference" SET DATA TYPE DECIMAL(18,2),
ALTER COLUMN "totalSales" SET DATA TYPE DECIMAL(18,2),
ALTER COLUMN "cashSales" SET DATA TYPE DECIMAL(18,2),
ALTER COLUMN "transferSales" SET DATA TYPE DECIMAL(18,2);

-- AlterTable
ALTER TABLE "StockHistory" ADD COLUMN     "branchId" TEXT;

-- CreateIndex
CREATE INDEX "Order_branchId_createdAt_idx" ON "Order"("branchId", "createdAt");

-- AddForeignKey
ALTER TABLE "StockHistory" ADD CONSTRAINT "StockHistory_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE SET NULL ON UPDATE CASCADE;
