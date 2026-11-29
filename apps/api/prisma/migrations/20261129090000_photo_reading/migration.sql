-- NS-078 : accord pour la lecture des photos, et ce que le contact voit d'une photo. Ajout seul.
ALTER TABLE "User" ADD COLUMN "photoConsentAt" TIMESTAMP(3);
ALTER TABLE "Message" ADD COLUMN "mediaDescription" TEXT;
