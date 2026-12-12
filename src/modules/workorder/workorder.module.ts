import { Module } from '@nestjs/common'
import { WorkOrderController } from './workorder.controller'

@Module({ controllers: [WorkOrderController] })
export class WorkOrderModule {}
