import { Controller, Get } from '@nestjs/common'
import { getPlans } from '../../data/plan.data'

/** 计划看板：返回计划列表，taskId 由数据层实时推导（未取消任务占用） */
@Controller('plan-board')
export class PlanController {
  @Get()
  list() {
    return getPlans()
  }
}
