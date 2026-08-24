-- CreateTable
CREATE TABLE "ExtraService" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "price" INTEGER NOT NULL,
    "bookingId" TEXT NOT NULL,
    CONSTRAINT "ExtraService_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "Booking" ("id") ON DELETE CASCADE ON UPDATE CASCADE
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
    "status" TEXT NOT NULL DEFAULT 'Pending',
    "type" TEXT NOT NULL DEFAULT 'SelfPickup',
    "deliveryAddress" TEXT,
    "totalCost" INTEGER NOT NULL DEFAULT 0,
    "deposit" INTEGER NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "comment" TEXT,
    "customerName" TEXT,
    "customerPhone" TEXT,
    "customerEmail" TEXT,
    CONSTRAINT "Booking_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Booking_pickupPointId_fkey" FOREIGN KEY ("pickupPointId") REFERENCES "RentalPoint" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Booking_administratedById_fkey" FOREIGN KEY ("administratedById") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_Booking" ("administratedById", "clientId", "closeDate", "comment", "createdAt", "customerEmail", "customerName", "customerPhone", "deliveryAddress", "deposit", "endDate", "id", "pickupPointId", "startDate", "status", "totalCost", "type", "updatedAt") SELECT "administratedById", "clientId", "closeDate", "comment", "createdAt", "customerEmail", "customerName", "customerPhone", "deliveryAddress", "deposit", "endDate", "id", "pickupPointId", "startDate", "status", "totalCost", "type", "updatedAt" FROM "Booking";
DROP TABLE "Booking";
ALTER TABLE "new_Booking" RENAME TO "Booking";
CREATE TABLE "new_Product" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "name" TEXT NOT NULL,
    "SKU" TEXT NOT NULL,
    "InventoryNumber" INTEGER NOT NULL DEFAULT 0,
    "subCategoryId" TEXT NOT NULL,
    "descriptionHTML" TEXT,
    "deposit" INTEGER NOT NULL DEFAULT 0,
    "dailyPrice" INTEGER NOT NULL DEFAULT 0,
    "purchasePrice" INTEGER NOT NULL DEFAULT 0,
    "photo" TEXT,
    "mock" BOOLEAN NOT NULL DEFAULT false,
    CONSTRAINT "Product_subCategoryId_fkey" FOREIGN KEY ("subCategoryId") REFERENCES "SubCategory" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_Product" ("InventoryNumber", "SKU", "createdAt", "dailyPrice", "deposit", "descriptionHTML", "id", "mock", "name", "photo", "subCategoryId", "updatedAt") SELECT "InventoryNumber", "SKU", "createdAt", "dailyPrice", "deposit", "descriptionHTML", "id", "mock", "name", "photo", "subCategoryId", "updatedAt" FROM "Product";
DROP TABLE "Product";
ALTER TABLE "new_Product" RENAME TO "Product";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
