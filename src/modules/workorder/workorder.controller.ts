import { Body, Controller, Get, Post, Query } from '@nestjs/common'
import { createWorkOrder, getWorkOrder, getWorkOrders, getWorkOrdersPage, updateWorkOrder } from '../../data/workorder.data'
import { CreateWorkOrderDto, UpdateWorkOrderDto } from './dto/workorder.dto'
import { QueryWorkOrderDto, QueryWorkOrderPageDto } from './dto/query-workorder.dto'

@Controller('workorders')
export class WorkOrderController {
  @Get()
  list(@Query() query: QueryWorkOrderDto) {
    return getWorkOrders(query)
  }

  /** 列表分页：筛选 + page/pageSize，返回当前页与筛选后总数 */
  @Get('page')
  page(@Query() query: QueryWorkOrderPageDto) {
    return getWorkOrdersPage(query)
  }

  /** 详情：按编号查询单条工单 */
  @Get('detail')
  detail(@Query('id') id: string) {
    return getWorkOrder(id)
  }

  /** 新建工单，返回创建后的工单对象 */
  @Post('create')
  create(@Body() payload: CreateWorkOrderDto) {
    return createWorkOrder(payload)
  }

  /** 编辑工单，返回更新后的完整列表 */
  @Post('update')
  update(@Body() payload: UpdateWorkOrderDto) {
    return updateWorkOrder(payload)
  }
}
