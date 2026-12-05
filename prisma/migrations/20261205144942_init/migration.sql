-- CreateTable
CREATE TABLE "Player" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastSeenAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "Run" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "playerId" TEXT NOT NULL,
    "mode" TEXT NOT NULL,
    "runKey" TEXT NOT NULL,
    "startedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "finishedAt" DATETIME,
    "score" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "Run_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "Player" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Guess" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "runId" TEXT NOT NULL,
    "promptId" TEXT NOT NULL,
    "slot" INTEGER NOT NULL,
    "raw" TEXT NOT NULL,
    "answerId" TEXT,
    "tierIndex" INTEGER,
    "points" INTEGER NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Guess_runId_fkey" FOREIGN KEY ("runId") REFERENCES "Run" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "PickStat" (
    "promptId" TEXT NOT NULL,
    "answerId" TEXT NOT NULL,
    "count" INTEGER NOT NULL DEFAULT 0,

    PRIMARY KEY ("promptId", "answerId")
);

-- CreateTable
CREATE TABLE "PromptStat" (
    "promptId" TEXT NOT NULL PRIMARY KEY,
    "totalPicks" INTEGER NOT NULL DEFAULT 0
);

-- CreateTable
CREATE TABLE "Announcement" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "message" TEXT NOT NULL,
    "startsAt" DATETIME NOT NULL,
    "endsAt" DATETIME NOT NULL
);

-- CreateIndex
CREATE INDEX "Run_mode_runKey_idx" ON "Run"("mode", "runKey");

-- CreateIndex
CREATE UNIQUE INDEX "Run_playerId_mode_runKey_key" ON "Run"("playerId", "mode", "runKey");

-- CreateIndex
CREATE INDEX "Guess_promptId_idx" ON "Guess"("promptId");

-- CreateIndex
CREATE UNIQUE INDEX "Guess_runId_slot_key" ON "Guess"("runId", "slot");

-- CreateIndex
CREATE INDEX "Announcement_startsAt_endsAt_idx" ON "Announcement"("startsAt", "endsAt");
