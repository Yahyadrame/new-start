-- CreateEnum
CREATE TYPE "StatusKind" AS ENUM ('WORD', 'EXPRESSION', 'GRAMMAR', 'PRONUNCIATION', 'TIP');

-- CreateEnum
CREATE TYPE "StatusState" AS ENUM ('DRAFT', 'APPROVED', 'ARCHIVED');

-- CreateTable
CREATE TABLE "StatusItem" (
    "id" UUID NOT NULL,
    "kind" "StatusKind" NOT NULL,
    "topicSlug" TEXT,
    "agentSlug" TEXT,
    "level" "Cefr",
    "headline" TEXT NOT NULL,
    "bodyEn" TEXT NOT NULL,
    "bodyFr" TEXT NOT NULL,
    "source" TEXT NOT NULL,
    "state" "StatusState" NOT NULL DEFAULT 'DRAFT',
    "hash" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StatusItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StatusPost" (
    "id" UUID NOT NULL,
    "agentId" UUID NOT NULL,
    "day" DATE NOT NULL,
    "level" "Cefr" NOT NULL,
    "itemId" UUID NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StatusPost_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StatusView" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "postId" UUID NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StatusView_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Announcement" (
    "id" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "startsAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "endsAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Announcement_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "StatusItem_hash_key" ON "StatusItem"("hash");

-- CreateIndex
CREATE INDEX "StatusItem_state_topicSlug_idx" ON "StatusItem"("state", "topicSlug");

-- CreateIndex
CREATE UNIQUE INDEX "StatusPost_agentId_day_level_key" ON "StatusPost"("agentId", "day", "level");

-- CreateIndex
CREATE UNIQUE INDEX "StatusView_userId_postId_key" ON "StatusView"("userId", "postId");

-- AddForeignKey
ALTER TABLE "StatusPost" ADD CONSTRAINT "StatusPost_agentId_fkey" FOREIGN KEY ("agentId") REFERENCES "Agent"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StatusPost" ADD CONSTRAINT "StatusPost_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES "StatusItem"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StatusView" ADD CONSTRAINT "StatusView_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StatusView" ADD CONSTRAINT "StatusView_postId_fkey" FOREIGN KEY ("postId") REFERENCES "StatusPost"("id") ON DELETE CASCADE ON UPDATE CASCADE;

