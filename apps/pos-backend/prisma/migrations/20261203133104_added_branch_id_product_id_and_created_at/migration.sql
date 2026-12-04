-- CreateIndex
CREATE INDEX "StockHistory_branchId_createdAt_idx" ON "StockHistory"("branchId", "createdAt");

-- CreateIndex
CREATE INDEX "StockHistory_productId_createdAt_idx" ON "StockHistory"("productId", "createdAt");
