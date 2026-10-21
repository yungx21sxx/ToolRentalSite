/*
  Warnings:

  - A unique constraint covering the columns `[externalId]` on the table `Booking` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[externalId]` on the table `Product` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[externalId]` on the table `RentalPoint` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[externalId]` on the table `SubCategory` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[externalId]` on the table `User` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "Booking" ADD COLUMN "externalId" INTEGER;

-- AlterTable
ALTER TABLE "Product" ADD COLUMN "externalId" INTEGER;

-- AlterTable
ALTER TABLE "RentalPoint" ADD COLUMN "externalId" INTEGER;

-- AlterTable
ALTER TABLE "SubCategory" ADD COLUMN "externalId" INTEGER;

-- AlterTable
ALTER TABLE "User" ADD COLUMN "externalId" INTEGER;

-- CreateIndex
CREATE UNIQUE INDEX "Booking_externalId_key" ON "Booking"("externalId");

-- CreateIndex
CREATE UNIQUE INDEX "Product_externalId_key" ON "Product"("externalId");

-- CreateIndex
CREATE UNIQUE INDEX "RentalPoint_externalId_key" ON "RentalPoint"("externalId");

-- CreateIndex
CREATE UNIQUE INDEX "SubCategory_externalId_key" ON "SubCategory"("externalId");

-- CreateIndex
CREATE UNIQUE INDEX "User_externalId_key" ON "User"("externalId");
