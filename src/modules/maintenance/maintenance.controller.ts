import { Body, Controller, Get, Post, Query } from '@nestjs/common'
import {
  createMaintenanceOrder, getMaintenanceOrders, updateMaintenanceOrder, updateMaintenanceStatus,
} from '../../data/maintenance.data'
import {
  MaintenancePayloadDto, MaintenanceQueryDto, MaintenanceStatusDto, MaintenanceUpdateDto,
} from './dto/maintenance.dto'

/** 维保工单：开单 / 编辑 / 状态流转，设备名称在开单时快照。 */
@Controller('maintenance')
export class MaintenanceController {
  @Get()
  list(@Query() query: MaintenanceQueryDto) {
    return getMaintenanceOrders(query)
  }

  @Post('create')
  create(@Body() payload: MaintenancePayloadDto) {
    return createMaintenanceOrder(payload)
  }

  @Post('update')
  update(@Body() payload: MaintenanceUpdateDto) {
    return updateMaintenanceOrder(payload)
  }

  @Post('status')
  changeStatus(@Body() payload: MaintenanceStatusDto) {
    return updateMaintenanceStatus(payload)
  }
}
