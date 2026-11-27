-- CreateTable
CREATE TABLE "ProductSnapshot" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "productId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "SKU" TEXT,
    "InventoryNumber" TEXT,
    "subCategoryId" TEXT NOT NULL,
    "descriptionHTML" TEXT,
    "deposit" INTEGER NOT NULL,
    "dailyPrice" INTEGER NOT NULL,
    "purchasePrice" INTEGER NOT NULL,
    "forRent" BOOLEAN NOT NULL,
    "forSale" BOOLEAN NOT NULL,
    "salePrice" INTEGER NOT NULL,
    "saleStock" INTEGER NOT NULL,
    "slug" TEXT,
    "photo" TEXT,
    "mock" BOOLEAN NOT NULL,
    "externalId" INTEGER,
    "actorId" TEXT,
    "actorName" TEXT,
    "action" TEXT NOT NULL,
    CONSTRAINT "ProductSnapshot_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "ProductSnapshot_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ProductSnapshotRentalPoint" (
    "snapshotId" TEXT NOT NULL,
    "rentalPointId" TEXT NOT NULL,
    "stockQuantity" INTEGER NOT NULL,
    "isActive" BOOLEAN NOT NULL,
    "saleStock" INTEGER NOT NULL,
    "saleActive" BOOLEAN NOT NULL,

    PRIMARY KEY ("snapshotId", "rentalPointId"),
    CONSTRAINT "ProductSnapshotRentalPoint_snapshotId_fkey" FOREIGN KEY ("snapshotId") REFERENCES "ProductSnapshot" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "ProductSnapshot_productId_createdAt_idx" ON "ProductSnapshot"("productId", "createdAt");

-- CreateIndex
CREATE INDEX "ProductSnapshot_actorId_idx" ON "ProductSnapshot"("actorId");
