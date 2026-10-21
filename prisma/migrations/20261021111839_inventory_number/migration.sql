-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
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
    "photo" TEXT,
    "mock" BOOLEAN NOT NULL DEFAULT false,
    "externalId" INTEGER,
    CONSTRAINT "Product_subCategoryId_fkey" FOREIGN KEY ("subCategoryId") REFERENCES "SubCategory" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_Product" ("InventoryNumber", "SKU", "createdAt", "dailyPrice", "deposit", "descriptionHTML", "externalId", "id", "mock", "name", "photo", "purchasePrice", "subCategoryId", "updatedAt") SELECT "InventoryNumber", "SKU", "createdAt", "dailyPrice", "deposit", "descriptionHTML", "externalId", "id", "mock", "name", "photo", "purchasePrice", "subCategoryId", "updatedAt" FROM "Product";
DROP TABLE "Product";
ALTER TABLE "new_Product" RENAME TO "Product";
CREATE UNIQUE INDEX "Product_externalId_key" ON "Product"("externalId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
