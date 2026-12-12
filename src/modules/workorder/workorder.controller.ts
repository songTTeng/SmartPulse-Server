import { Controller, Get, Query } from '@nestjs/common'
import { getWorkOrders } from '../../data/workorder.data'
import { QueryWorkOrderDto } from './dto/query-workorder.dto'

@Controller('workorders')
export class WorkOrderController {
  @Get()
  list(@Query() query: QueryWorkOrderDto) {
    return getWorkOrders(query)
  }
}
