CREATE TABLE "extra_service_booking_link" (
    "bookingId" TEXT NOT NULL,
    "extraServiceId" TEXT NOT NULL
);

INSERT INTO "extra_service_booking_link" ("bookingId", "extraServiceId")
SELECT e."bookingId", canon."id"
FROM "ExtraService" e
INNER JOIN (
    SELECT "name", MIN("id") AS "id"
    FROM "ExtraService"
    GROUP BY "name"
) AS canon ON canon."name" = e."name"
WHERE e."bookingId" IS NOT NULL
GROUP BY e."bookingId", canon."id";

CREATE TABLE "extra_service_sale_link" (
    "saleOrderId" TEXT NOT NULL,
    "extraServiceId" TEXT NOT NULL
);

INSERT INTO "extra_service_sale_link" ("saleOrderId", "extraServiceId")
SELECT e."saleOrderId", canon."id"
FROM "ExtraService" e
INNER JOIN (
    SELECT "name", MIN("id") AS "id"
    FROM "ExtraService"
    GROUP BY "name"
) AS canon ON canon."name" = e."name"
WHERE e."saleOrderId" IS NOT NULL
GROUP BY e."saleOrderId", canon."id";

PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_ExtraService" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "price" INTEGER NOT NULL
);
INSERT INTO "new_ExtraService" ("id", "name", "price")
SELECT e."id", e."name", e."price"
FROM "ExtraService" e
INNER JOIN (
    SELECT MIN("id") AS "id"
    FROM "ExtraService"
    GROUP BY "name"
) AS canon ON canon."id" = e."id";
DROP TABLE "ExtraService";
ALTER TABLE "new_ExtraService" RENAME TO "ExtraService";
CREATE UNIQUE INDEX "ExtraService_name_key" ON "ExtraService"("name");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

CREATE TABLE "_BookingToExtraService" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,
    CONSTRAINT "_BookingToExtraService_A_fkey" FOREIGN KEY ("A") REFERENCES "Booking" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "_BookingToExtraService_B_fkey" FOREIGN KEY ("B") REFERENCES "ExtraService" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

INSERT INTO "_BookingToExtraService" ("A", "B")
SELECT "bookingId", "extraServiceId" FROM "extra_service_booking_link";

CREATE UNIQUE INDEX "_BookingToExtraService_AB_unique" ON "_BookingToExtraService"("A", "B");
CREATE INDEX "_BookingToExtraService_B_index" ON "_BookingToExtraService"("B");

CREATE TABLE "_ExtraServiceToSaleOrder" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,
    CONSTRAINT "_ExtraServiceToSaleOrder_A_fkey" FOREIGN KEY ("A") REFERENCES "ExtraService" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "_ExtraServiceToSaleOrder_B_fkey" FOREIGN KEY ("B") REFERENCES "SaleOrder" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

INSERT INTO "_ExtraServiceToSaleOrder" ("A", "B")
SELECT "extraServiceId", "saleOrderId" FROM "extra_service_sale_link";

CREATE UNIQUE INDEX "_ExtraServiceToSaleOrder_AB_unique" ON "_ExtraServiceToSaleOrder"("A", "B");
CREATE INDEX "_ExtraServiceToSaleOrder_B_index" ON "_ExtraServiceToSaleOrder"("B");

DROP TABLE "extra_service_booking_link";
DROP TABLE "extra_service_sale_link";
