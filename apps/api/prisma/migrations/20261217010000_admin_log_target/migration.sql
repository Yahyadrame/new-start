-- Étendre seulement : colonne facultative et index, l'ancienne version continue de tourner.
ALTER TABLE "AdminLog" ADD COLUMN "target" TEXT;
CREATE INDEX "AdminLog_action_createdAt_idx" ON "AdminLog"("action", "createdAt");
