import { Body, Controller, Get, Post } from '@nestjs/common'
import {
  createTask, getTasks, updateTask, updateTaskStatus,
} from '../../data/task.data'
import {
  CreateTaskDto, TaskStatusDto, UpdateTaskDto,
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
