import { Type } from 'class-transformer'
import { IsIn, IsInt, IsNotEmpty, IsOptional, IsString, Max, Min } from 'class-validator'

/** 与前端 TaskQuery 一致，导出筛选参数全部可选 */
export class TaskQueryDto {
  @IsOptional() @IsString() keyword?: string
  @IsOptional() @IsString() assignee?: string
  @IsOptional() @IsString() status?: string
  @IsOptional() @IsString() priority?: string
}

/** 列表分页入参：继承筛选条件，page/pageSize 由 query string 转成数字并约束范围 */
export class TaskPageQueryDto extends TaskQueryDto {
  @Type(() => Number) @IsInt() @Min(1) page: number = 1
  @Type(() => Number) @IsInt() @Min(1) @Max(100) pageSize: number = 10
}

/** 新建派发任务参数（对齐 TaskDispatchPayload） */
export class CreateTaskDto {
  @IsNotEmpty() @IsString() planId!: string
  @IsNotEmpty() @IsString() assignee!: string
  @IsIn(['紧急', '高', '中', '低']) priority!: '紧急' | '高' | '中' | '低'
  @IsNotEmpty() @IsString() deadline!: string
  // remark 前端类型为必填，但允许空字符串（无备注场景），用 IsString 而非 IsNotEmpty
  @IsString() remark!: string
  @IsOptional() @IsString() title?: string
}

/** 编辑任务参数（对齐 TaskUpdatePayload） */
export class UpdateTaskDto {
  @IsNotEmpty() @IsString() id!: string
  @IsNotEmpty() @IsString() assignee!: string
  @IsIn(['紧急', '高', '中', '低']) priority!: '紧急' | '高' | '中' | '低'
  @IsNotEmpty() @IsString() deadline!: string
  @IsString() remark!: string
}

/** 状态流转参数（对齐 TaskStatusPayload） */
export class TaskStatusDto {
  @IsNotEmpty() @IsString() id!: string
  @IsIn(['待接单', '执行中', '已完成', '已取消']) status!: '待接单' | '执行中' | '已完成' | '已取消'
}
