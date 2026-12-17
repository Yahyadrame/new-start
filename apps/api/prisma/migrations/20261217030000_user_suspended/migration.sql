-- Étendre seulement : colonne facultative, l'ancienne version l'ignore.
ALTER TABLE "User" ADD COLUMN "suspendedAt" TIMESTAMP(3);
