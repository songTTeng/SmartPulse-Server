import { Global, Module } from '@nestjs/common'
import { PrismaService } from './prisma.service'

/** 全局数据库模块：AppModule 引入一次，其余模块无需重复 imports。 */
@Global()
@Module({
  providers: [PrismaService],
  exports: [PrismaService],
})
export class DatabaseModule {}
