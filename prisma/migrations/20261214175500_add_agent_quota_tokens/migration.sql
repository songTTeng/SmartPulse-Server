-- 用量表增加 token 累计列
ALTER TABLE "AgentQuotaUsage" ADD COLUMN "usedTokens" INTEGER NOT NULL DEFAULT 0;
