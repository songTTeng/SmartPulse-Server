import { Module } from '@nestjs/common'
import { ParamController, DictController, NoticeController } from './config.controller'

@Module({ controllers: [ParamController, DictController, NoticeController] })
export class ConfigModule {}
