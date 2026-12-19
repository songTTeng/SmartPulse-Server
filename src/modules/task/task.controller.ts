import { Body, Controller, Get, Post, Query } from '@nestjs/common'
import {
  createTask, getTasks, getTasksPage, updateTask, updateTaskStatus,
} from '../../data/task.data'
import {
  CreateTaskDto, TaskPageQueryDto, TaskStatusDto, UpdateTaskDto,
} from './dto/task.dto'

/**
 * 派发任务接口：列表 / 新建 / 编辑 / 状态流转。
 * controller 只做路由，业务校验与持久化都在 task.data 层，
 * 返回值由全局拦截器统一包装为 { code, message, data }。
 */
@Controller('tasks')
export class TaskController {
  @Get()
  list() {
    return getTasks()
  }

  /** 列表分页：筛选 + page/pageSize，返回当前页与筛选后总数 */
  @Get('page')
  page(@Query() query: TaskPageQueryDto) {
    return getTasksPage(query)
  }

  /** 新建任务返回单个对象（对齐前端 TaskDispatchPayload → DispatchTask） */
  @Post('create')
  create(@Body() payload: CreateTaskDto) {
    return createTask(payload)
  }

  /** 编辑任务返回更新后的完整列表（对齐前端 post<DispatchTask[]>） */
  @Post('update')
  update(@Body() payload: UpdateTaskDto) {
    return updateTask(payload)
  }

  /** 状态流转返回更新后的完整列表 */
  @Post('status')
  changeStatus(@Body() payload: TaskStatusDto) {
    return updateTaskStatus(payload)
  }
}
