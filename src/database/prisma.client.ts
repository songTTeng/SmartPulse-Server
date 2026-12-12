import { PrismaClient } from '@prisma/client'

/**
 * 全局唯一的 PrismaClient：data 层用普通函数导出，无法依赖 Nest 注入，
 * PrismaService 也复用本实例，保证全应用只有一个连接池。
 */
export const prisma = new PrismaClient({ log: ['error', 'warn'] })
