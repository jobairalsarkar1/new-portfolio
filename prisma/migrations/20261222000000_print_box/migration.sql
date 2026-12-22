-- CreateTable
CREATE TABLE "public"."PrintFile" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "size" INTEGER NOT NULL,
    "publicId" TEXT NOT NULL,
    "resourceType" TEXT NOT NULL,
    "format" TEXT,
    "hidden" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PrintFile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."PrintCode" (
    "id" TEXT NOT NULL,
    "codeHash" TEXT NOT NULL,
    "fileId" TEXT,
    "usedAt" TIMESTAMP(3),
    "cancelledAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PrintCode_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."PrintSession" (
    "id" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "codeId" TEXT NOT NULL,
    "fileId" TEXT,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "endedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PrintSession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."PrintFailure" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PrintFailure_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "PrintFile_publicId_key" ON "public"."PrintFile"("publicId");

-- CreateIndex
CREATE UNIQUE INDEX "PrintCode_codeHash_key" ON "public"."PrintCode"("codeHash");

-- CreateIndex
CREATE UNIQUE INDEX "PrintSession_tokenHash_key" ON "public"."PrintSession"("tokenHash");

-- CreateIndex
CREATE INDEX "PrintFailure_createdAt_idx" ON "public"."PrintFailure"("createdAt");

-- AddForeignKey
ALTER TABLE "public"."PrintCode" ADD CONSTRAINT "PrintCode_fileId_fkey" FOREIGN KEY ("fileId") REFERENCES "public"."PrintFile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."PrintSession" ADD CONSTRAINT "PrintSession_codeId_fkey" FOREIGN KEY ("codeId") REFERENCES "public"."PrintCode"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."PrintSession" ADD CONSTRAINT "PrintSession_fileId_fkey" FOREIGN KEY ("fileId") REFERENCES "public"."PrintFile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

