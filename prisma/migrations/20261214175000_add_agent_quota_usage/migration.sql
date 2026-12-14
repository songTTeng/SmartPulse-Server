-- 联网搜索月度用量：应用内统计，避免超过方舟免费额度后产生费用
CREATE TABLE "AgentQuotaUsage" (
    "month" TEXT NOT NULL PRIMARY KEY,
    "used" INTEGER NOT NULL DEFAULT 0,
    "updatedAt" DATETIME NOT NULL
);
