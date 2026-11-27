-- CreateTable
CREATE TABLE "ProductSnapshotPhoto" (
    "snapshotId" TEXT NOT NULL,
    "photoId" TEXT NOT NULL,
    "urlMin" TEXT NOT NULL,
    "urlFull" TEXT NOT NULL,
    "rotation" INTEGER NOT NULL,
    "position" INTEGER NOT NULL,

    PRIMARY KEY ("snapshotId", "photoId"),
    CONSTRAINT "ProductSnapshotPhoto_snapshotId_fkey" FOREIGN KEY ("snapshotId") REFERENCES "ProductSnapshot" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
