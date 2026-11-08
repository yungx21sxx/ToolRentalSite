-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_ExtraService" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "price" INTEGER NOT NULL,
    "bookingId" TEXT,
    "saleOrderId" TEXT,
    CONSTRAINT "ExtraService_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "Booking" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "ExtraService_saleOrderId_fkey" FOREIGN KEY ("saleOrderId") REFERENCES "SaleOrder" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_ExtraService" ("bookingId", "id", "name", "price") SELECT "bookingId", "id", "name", "price" FROM "ExtraService";
DROP TABLE "ExtraService";
ALTER TABLE "new_ExtraService" RENAME TO "ExtraService";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
