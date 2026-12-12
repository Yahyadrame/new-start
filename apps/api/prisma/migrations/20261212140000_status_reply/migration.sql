-- Réponse à un statut (NS-410) : colonne facultative, compatible avec la version en ligne.
ALTER TABLE "Message" ADD COLUMN "statusPostId" UUID;

ALTER TABLE "Message" ADD CONSTRAINT "Message_statusPostId_fkey" FOREIGN KEY ("statusPostId") REFERENCES "StatusPost"("id") ON DELETE SET NULL ON UPDATE CASCADE;
