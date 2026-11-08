-- AlterTable
ALTER TABLE "RentalPoint" ADD COLUMN "lat" REAL;
ALTER TABLE "RentalPoint" ADD COLUMN "lng" REAL;

-- CreateTable
CREATE TABLE "SaleOrder" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "clientId" TEXT,
    "pickupPointId" TEXT NOT NULL,
    "type" TEXT NOT NULL DEFAULT 'SelfPickup',
    "deliveryAddress" TEXT,
    "deliveryCost" INTEGER NOT NULL DEFAULT 0,
    "totalCost" INTEGER NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'SiteRequest',
    "customerName" TEXT,
    "customerPhone" TEXT,
    "customerEmail" TEXT,
    "comment" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "SaleOrder_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "SaleOrder_pickupPointId_fkey" FOREIGN KEY ("pickupPointId") REFERENCES "RentalPoint" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "SaleOrderItem" (
    "saleOrderId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL DEFAULT 1,
    "price" INTEGER NOT NULL DEFAULT 0,

    PRIMARY KEY ("saleOrderId", "productId"),
    CONSTRAINT "SaleOrderItem_saleOrderId_fkey" FOREIGN KEY ("saleOrderId") REFERENCES "SaleOrder" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "SaleOrderItem_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Booking" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "startDate" DATETIME NOT NULL,
    "endDate" DATETIME NOT NULL,
    "closeDate" DATETIME,
    "clientId" TEXT,
    "pickupPointId" TEXT NOT NULL,
    "administratedById" TEXT,
    "saleAmount" INTEGER NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'SiteRequest',
    "type" TEXT NOT NULL DEFAULT 'SelfPickup',
    "deliveryAddress" TEXT,
    "totalCost" INTEGER NOT NULL DEFAULT 0,
    "deposit" INTEGER NOT NULL DEFAULT 0,
    "deliveryCost" INTEGER NOT NULL DEFAULT 0,
    "saleTotalCost" INTEGER NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "comment" TEXT,
    "customerName" TEXT,
    "customerPhone" TEXT,
    "customerEmail" TEXT,
    "externalId" INTEGER,
    CONSTRAINT "Booking_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Booking_pickupPointId_fkey" FOREIGN KEY ("pickupPointId") REFERENCES "RentalPoint" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Booking_administratedById_fkey" FOREIGN KEY ("administratedById") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_Booking" ("administratedById", "clientId", "closeDate", "comment", "createdAt", "customerEmail", "customerName", "customerPhone", "deliveryAddress", "deposit", "endDate", "externalId", "id", "pickupPointId", "saleAmount", "saleTotalCost", "startDate", "status", "totalCost", "type", "updatedAt") SELECT "administratedById", "clientId", "closeDate", "comment", "createdAt", "customerEmail", "customerName", "customerPhone", "deliveryAddress", "deposit", "endDate", "externalId", "id", "pickupPointId", "saleAmount", "saleTotalCost", "startDate", "status", "totalCost", "type", "updatedAt" FROM "Booking";
DROP TABLE "Booking";
ALTER TABLE "new_Booking" RENAME TO "Booking";
CREATE UNIQUE INDEX "Booking_externalId_key" ON "Booking"("externalId");
CREATE TABLE "new_Product" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "name" TEXT NOT NULL,
    "SKU" TEXT,
    "InventoryNumber" TEXT,
    "subCategoryId" TEXT NOT NULL,
    "descriptionHTML" TEXT,
    "deposit" INTEGER NOT NULL DEFAULT 0,
    "dailyPrice" INTEGER NOT NULL DEFAULT 0,
    "purchasePrice" INTEGER NOT NULL DEFAULT 0,
    "forRent" BOOLEAN NOT NULL DEFAULT true,
    "forSale" BOOLEAN NOT NULL DEFAULT false,
    "salePrice" INTEGER NOT NULL DEFAULT 0,
    "saleStock" INTEGER NOT NULL DEFAULT 0,
    "slug" TEXT,
    "photo" TEXT,
    "mock" BOOLEAN NOT NULL DEFAULT false,
    "externalId" INTEGER,
    CONSTRAINT "Product_subCategoryId_fkey" FOREIGN KEY ("subCategoryId") REFERENCES "SubCategory" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_Product" ("InventoryNumber", "SKU", "createdAt", "dailyPrice", "deposit", "descriptionHTML", "externalId", "id", "mock", "name", "photo", "purchasePrice", "subCategoryId", "updatedAt") SELECT "InventoryNumber", "SKU", "createdAt", "dailyPrice", "deposit", "descriptionHTML", "externalId", "id", "mock", "name", "photo", "purchasePrice", "subCategoryId", "updatedAt" FROM "Product";
DROP TABLE "Product";
ALTER TABLE "new_Product" RENAME TO "Product";
CREATE UNIQUE INDEX "Product_slug_key" ON "Product"("slug");
CREATE UNIQUE INDEX "Product_externalId_key" ON "Product"("externalId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE INDEX "SaleOrderItem_productId_idx" ON "SaleOrderItem"("productId");
