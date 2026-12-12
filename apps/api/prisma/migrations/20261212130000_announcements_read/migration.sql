-- AlterTable : ajout seul, null = jamais ouvert (on compte alors depuis la création du compte)
ALTER TABLE "User" ADD COLUMN "announcementsReadAt" TIMESTAMP(3);
