-- Index des chiffres de la console (NS-704) : ajouts seuls, compatibles avec la version en ligne.
CREATE INDEX "User_createdAt_idx" ON "User"("createdAt");

CREATE INDEX "DailyActivity_day_idx" ON "DailyActivity"("day");

CREATE INDEX "EpisodeProgress_completedDay_idx" ON "EpisodeProgress"("completedDay");
