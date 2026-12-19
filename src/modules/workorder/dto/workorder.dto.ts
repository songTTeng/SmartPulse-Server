import { Type } from 'class-transformer'
import {
  ArrayMaxSize, IsArray, IsIn, IsInt, IsNotEmpty, IsNumber, IsOptional, IsString, Min, ValidateNested,
} from 'class-validator'

const ORDER_STATUS = ['生产中', '待排产', '已完工', '已暂停', '已取消'] as const
const ORDER_PRIORITY = ['紧急', '高', '中', '低'] as const

/** 附件入参：上传接口返回后由前端回传，服务端只做结构校验 */
export class AttachmentDto {
  @IsString() uid!: string
  @IsString() name!: string
  @IsString() url!: string
  @IsNumber() size!: number
  @IsString() mime!: string
}

/** 新建工单参数（对齐 WorkOrderPayload） */
export class CreateWorkOrderDto {
  @IsNotEmpty() @IsString() name!: string
  @IsNotEmpty() @IsString() product!: string
  @IsNotEmpty() @IsString() line!: string
  @IsInt() @Min(1) qty!: number
  @IsIn(ORDER_STATUS) status!: typeof ORDER_STATUS[number]
  @IsIn(ORDER_PRIORITY) priority!: typeof ORDER_PRIORITY[number]
  @IsNotEmpty() @IsString() owner!: string
  @IsNotEmpty() @IsString() planEnd!: string
  @IsOptional() @IsArray() @ArrayMaxSize(20) @ValidateNested({ each: true }) @Type(() => AttachmentDto)
  attachments?: AttachmentDto[]
}

/** 编辑工单参数（对齐 WorkOrderUpdatePayload） */
export class UpdateWorkOrderDto {
  @IsNotEmpty() @IsString() id!: string
  @IsNotEmpty() @IsString() name!: string
  @IsNotEmpty() @IsString() product!: string
  @IsNotEmpty() @IsString() line!: string
  @IsInt() @Min(1) qty!: number
  @IsInt() @Min(0) done!: number
  @IsIn(ORDER_STATUS) status!: typeof ORDER_STATUS[number]
  @IsIn(ORDER_PRIORITY) priority!: typeof ORDER_PRIORITY[number]
  @IsNotEmpty() @IsString() owner!: string
  @IsNotEmpty() @IsString() planEnd!: string
  @IsOptional() @IsArray() @ArrayMaxSize(20) @ValidateNested({ each: true }) @Type(() => AttachmentDto)
  attachments?: AttachmentDto[]
}
