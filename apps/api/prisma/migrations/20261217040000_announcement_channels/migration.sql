-- Étendre seulement : colonnes avec valeur par défaut ou facultatives, nouvelle table.
ALTER TABLE "Announcement" ADD COLUMN "channels" TEXT[] DEFAULT ARRAY['status']::TEXT[],
ADD COLUMN "buttonLabel" TEXT,
ADD COLUMN "buttonPath" TEXT;

CREATE TABLE "AnnouncementView" (
    "id" UUID NOT NULL DEFAULT uuidv7(),
    "announcementId" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AnnouncementView_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "AnnouncementView_announcementId_userId_key" ON "AnnouncementView"("announcementId", "userId");
CREATE INDEX "AnnouncementView_userId_idx" ON "AnnouncementView"("userId");

ALTER TABLE "AnnouncementView" ADD CONSTRAINT "AnnouncementView_announcementId_fkey" FOREIGN KEY ("announcementId") REFERENCES "Announcement"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AnnouncementView" ADD CONSTRAINT "AnnouncementView_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
