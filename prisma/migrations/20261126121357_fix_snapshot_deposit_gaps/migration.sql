/*
  Warnings:

  - The primary key for the `DepositItem` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - The required column `id` was added to the `DepositItem` table with a prisma-level default value. This is not possible if the table is not empty. Please add this column as optional, then populate it before making it required.
  - Added the required column `productName` to the `DepositItem` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "ProductSnapshot" ADD COLUMN "subCategoryLabel" TEXT;

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Deposit" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "bookingId" TEXT NOT NULL,
    "amount" INTEGER NOT NULL,
    "acceptedAt" DATETIME NOT NULL,
    "returnedAt" DATETIME,
    "createdById" TEXT,
    "actorName" TEXT,
    "returnedById" TEXT,
    "returnedByName" TEXT,
    CONSTRAINT "Deposit_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "Booking" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Deposit_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Deposit_returnedById_fkey" FOREIGN KEY ("returnedById") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_Deposit" ("acceptedAt", "actorName", "amount", "bookingId", "createdById", "id", "returnedAt") SELECT "acceptedAt", "actorName", "amount", "bookingId", "createdById", "id", "returnedAt" FROM "Deposit";
DROP TABLE "Deposit";
ALTER TABLE "new_Deposit" RENAME TO "Deposit";
CREATE INDEX "Deposit_bookingId_idx" ON "Deposit"("bookingId");
CREATE INDEX "Deposit_acceptedAt_idx" ON "Deposit"("acceptedAt");
CREATE INDEX "Deposit_createdById_idx" ON "Deposit"("createdById");
CREATE TABLE "new_DepositItem" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "depositId" TEXT NOT NULL,
    "productId" TEXT,
    "productName" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,
    "amount" INTEGER NOT NULL,
    CONSTRAINT "DepositItem_depositId_fkey" FOREIGN KEY ("depositId") REFERENCES "Deposit" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "DepositItem_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_DepositItem" ("id", "depositId", "productId", "productName", "quantity", "amount")
SELECT lower(hex(randomblob(16))), item."depositId", item."productId", COALESCE(product."name", 'Товар'), item."quantity", item."amount"
FROM "DepositItem" item
LEFT JOIN "Product" product ON product."id" = item."productId";
DROP TABLE "DepositItem";
ALTER TABLE "new_DepositItem" RENAME TO "DepositItem";
CREATE INDEX "DepositItem_depositId_idx" ON "DepositItem"("depositId");
CREATE INDEX "DepositItem_productId_idx" ON "DepositItem"("productId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
