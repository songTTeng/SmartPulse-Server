import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common'
import { prisma } from './prisma.client'

/** 通过 Nest 生命周期管理共享 PrismaClient 的连接与释放。 */
@Injectable()
export class PrismaService implements OnModuleInit, OnModuleDestroy {
  async onModuleInit(): Promise<void> {
    await prisma.$connect()
  }

  async onModuleDestroy(): Promise<void> {
    await prisma.$disconnect()
  }
}
