/*
  Warnings:

  - You are about to drop the column `saleDeposit` on the `Booking` table. All the data in the column will be lost.

*/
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
    "saleTotalCost" INTEGER NOT NULL DEFAULT 0,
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
INSERT INTO "new_Booking" ("administratedById", "clientId", "closeDate", "comment", "createdAt", "customerEmail", "customerName", "customerPhone", "deliveryAddress", "deposit", "endDate", "id", "pickupPointId", "saleAmount", "saleTotalCost", "startDate", "status", "totalCost", "type", "updatedAt") SELECT "administratedById", "clientId", "closeDate", "comment", "createdAt", "customerEmail", "customerName", "customerPhone", "deliveryAddress", "deposit", "endDate", "id", "pickupPointId", "saleAmount", "saleTotalCost", "startDate", "status", "totalCost", "type", "updatedAt" FROM "Booking";
DROP TABLE "Booking";
ALTER TABLE "new_Booking" RENAME TO "Booking";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
