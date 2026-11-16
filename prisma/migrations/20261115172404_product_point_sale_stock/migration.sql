-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_ProductRentalPoint" (
    "productId" TEXT NOT NULL,
    "rentalPointId" TEXT NOT NULL,
    "stockQuantity" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "saleStock" INTEGER NOT NULL DEFAULT 0,
    "saleActive" BOOLEAN NOT NULL DEFAULT false,

    PRIMARY KEY ("productId", "rentalPointId"),
    CONSTRAINT "ProductRentalPoint_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "ProductRentalPoint_rentalPointId_fkey" FOREIGN KEY ("rentalPointId") REFERENCES "RentalPoint" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_ProductRentalPoint" ("isActive", "productId", "rentalPointId", "stockQuantity") SELECT "isActive", "productId", "rentalPointId", "stockQuantity" FROM "ProductRentalPoint";
DROP TABLE "ProductRentalPoint";
ALTER TABLE "new_ProductRentalPoint" RENAME TO "ProductRentalPoint";
CREATE INDEX "ProductRentalPoint_rentalPointId_idx" ON "ProductRentalPoint"("rentalPointId");
CREATE INDEX "ProductRentalPoint_productId_idx" ON "ProductRentalPoint"("productId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

INSERT INTO "ProductRentalPoint" ("productId", "rentalPointId", "stockQuantity", "isActive", "saleStock", "saleActive")
SELECT "Product"."id", "RentalPoint"."id", 0, false, 0, false
FROM "Product"
CROSS JOIN "RentalPoint"
WHERE NOT EXISTS (
    SELECT 1
    FROM "ProductRentalPoint" AS "existing"
    WHERE "existing"."productId" = "Product"."id"
      AND "existing"."rentalPointId" = "RentalPoint"."id"
);

UPDATE "ProductRentalPoint"
SET "saleStock" = (abs(random()) % 5) + 1,
    "saleActive" = true;

UPDATE "Product"
SET "saleStock" = (
    SELECT COALESCE(SUM("ProductRentalPoint"."saleStock"), 0)
    FROM "ProductRentalPoint"
    WHERE "ProductRentalPoint"."productId" = "Product"."id"
      AND "ProductRentalPoint"."saleActive" = true
);
