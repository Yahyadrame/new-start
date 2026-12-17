-- Étendre seulement : nouvelle table, rien n'existant n'est touché.
CREATE TABLE "AdminTotp" (
    "id" UUID NOT NULL DEFAULT uuidv7(),
    "userId" UUID NOT NULL,
    "secret" TEXT NOT NULL,
    "confirmedAt" TIMESTAMP(3),
    "failures" INTEGER NOT NULL DEFAULT 0,
    "lockedUntil" TIMESTAMP(3),
    "lastStep" INTEGER NOT NULL DEFAULT 0,
    "verifiedUntil" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AdminTotp_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "AdminTotp_userId_key" ON "AdminTotp"("userId");

ALTER TABLE "AdminTotp" ADD CONSTRAINT "AdminTotp_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
