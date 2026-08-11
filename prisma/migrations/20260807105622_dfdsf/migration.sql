-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_User" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "temporary" BOOLEAN NOT NULL DEFAULT false,
    "role" TEXT NOT NULL DEFAULT 'User',
    "name" TEXT NOT NULL,
    "surname" TEXT,
    "patronymic" TEXT,
    "emailVerified" BOOLEAN NOT NULL DEFAULT false,
    "source" TEXT NOT NULL DEFAULT 'Submit',
    "email" TEXT,
    "phone" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "address" TEXT,
    "comment" TEXT,
    "clientType" TEXT NOT NULL DEFAULT 'Individual',
    "saleAmount" INTEGER NOT NULL DEFAULT 0,
    "birthday" DATETIME,
    "passportSeries" TEXT,
    "passportNumber" TEXT,
    "passportIssuedBy" TEXT,
    "passportDepartmentCode" TEXT,
    "passportIssuedAt" DATETIME,
    "birthPlace" TEXT
);
INSERT INTO "new_User" ("address", "birthPlace", "birthday", "clientType", "comment", "createdAt", "email", "emailVerified", "id", "name", "passportDepartmentCode", "passportIssuedAt", "passportIssuedBy", "passportNumber", "passportSeries", "patronymic", "phone", "role", "saleAmount", "surname", "temporary") SELECT "address", "birthPlace", "birthday", "clientType", "comment", "createdAt", "email", "emailVerified", "id", "name", "passportDepartmentCode", "passportIssuedAt", "passportIssuedBy", "passportNumber", "passportSeries", "patronymic", "phone", "role", "saleAmount", "surname", "temporary" FROM "User";
DROP TABLE "User";
ALTER TABLE "new_User" RENAME TO "User";
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");
CREATE UNIQUE INDEX "User_phone_key" ON "User"("phone");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
