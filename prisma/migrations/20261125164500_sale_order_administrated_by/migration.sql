-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_SaleOrder" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "clientId" TEXT,
    "pickupPointId" TEXT NOT NULL,
    "administratedById" TEXT,
    "type" TEXT NOT NULL DEFAULT 'SelfPickup',
    "deliveryAddress" TEXT,
    "deliveryCost" INTEGER NOT NULL DEFAULT 0,
    "totalCost" INTEGER NOT NULL DEFAULT 0,
    "saleAmount" INTEGER NOT NULL DEFAULT 0,
    "saleTotalCost" INTEGER NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'SiteRequest',
    "customerName" TEXT,
    "customerPhone" TEXT,
    "customerEmail" TEXT,
    "comment" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "SaleOrder_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "SaleOrder_pickupPointId_fkey" FOREIGN KEY ("pickupPointId") REFERENCES "RentalPoint" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "SaleOrder_administratedById_fkey" FOREIGN KEY ("administratedById") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_SaleOrder" ("id", "clientId", "pickupPointId", "type", "deliveryAddress", "deliveryCost", "totalCost", "saleAmount", "saleTotalCost", "status", "customerName", "customerPhone", "customerEmail", "comment", "createdAt", "updatedAt") SELECT "id", "clientId", "pickupPointId", "type", "deliveryAddress", "deliveryCost", "totalCost", "saleAmount", "saleTotalCost", "status", "customerName", "customerPhone", "customerEmail", "comment", "createdAt", "updatedAt" FROM "SaleOrder";
DROP TABLE "SaleOrder";
ALTER TABLE "new_SaleOrder" RENAME TO "SaleOrder";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
