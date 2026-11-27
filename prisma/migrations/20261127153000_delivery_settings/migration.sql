-- CreateTable
CREATE TABLE "DeliverySettings" (
    "id" INTEGER NOT NULL PRIMARY KEY DEFAULT 1,
    "freeDistanceKm" INTEGER NOT NULL DEFAULT 5,
    "pricePerKm" INTEGER NOT NULL DEFAULT 50,
    "maxDistanceKm" INTEGER NOT NULL DEFAULT 30,
    "updatedAt" DATETIME NOT NULL
);

-- Seed default values (same as previous hardcoded constants)
INSERT INTO "DeliverySettings" ("id", "freeDistanceKm", "pricePerKm", "maxDistanceKm", "updatedAt")
VALUES (1, 5, 50, 30, CURRENT_TIMESTAMP);
