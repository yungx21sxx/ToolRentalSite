-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Deposit" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "bookingId" TEXT NOT NULL,
    "acceptedAmount" INTEGER NOT NULL,
    "returnedAmount" INTEGER,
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
INSERT INTO "new_Deposit" ("acceptedAmount", "acceptedAt", "actorName", "bookingId", "createdById", "id", "returnedAmount", "returnedAt", "returnedById", "returnedByName")
SELECT "amount", "acceptedAt", "actorName", "bookingId", "createdById", "id", CASE WHEN "returnedAt" IS NOT NULL THEN "amount" ELSE NULL END, "returnedAt", "returnedById", "returnedByName" FROM "Deposit";
DROP TABLE "Deposit";
ALTER TABLE "new_Deposit" RENAME TO "Deposit";
CREATE INDEX "Deposit_bookingId_idx" ON "Deposit"("bookingId");
CREATE INDEX "Deposit_acceptedAt_idx" ON "Deposit"("acceptedAt");
CREATE INDEX "Deposit_createdById_idx" ON "Deposit"("createdById");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
