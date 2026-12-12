-- CreateTable
CREATE TABLE "ProductionPlan" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "title" TEXT NOT NULL,
    "product" TEXT NOT NULL,
    "line" TEXT NOT NULL,
    "qty" INTEGER NOT NULL,
    "done" INTEGER NOT NULL,
    "status" TEXT NOT NULL,
    "priority" TEXT NOT NULL,
    "owner" TEXT NOT NULL,
    "planStart" TEXT NOT NULL,
    "planEnd" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "DispatchTask" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "planId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "line" TEXT NOT NULL,
    "assignee" TEXT NOT NULL,
    "priority" TEXT NOT NULL,
    "deadline" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "progress" INTEGER NOT NULL DEFAULT 0,
    "remark" TEXT NOT NULL DEFAULT '',
    "createdAt" TEXT NOT NULL
);

-- CreateIndex
CREATE INDEX "ProductionPlan_status_idx" ON "ProductionPlan"("status");

-- CreateIndex
CREATE INDEX "ProductionPlan_planEnd_idx" ON "ProductionPlan"("planEnd");

-- CreateIndex
CREATE INDEX "DispatchTask_planId_idx" ON "DispatchTask"("planId");

-- CreateIndex
CREATE INDEX "DispatchTask_status_idx" ON "DispatchTask"("status");
