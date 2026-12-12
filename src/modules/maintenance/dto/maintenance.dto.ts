import { IsIn, IsNotEmpty, IsOptional, IsString } from 'class-validator'

export class MaintenanceQueryDto {
  @IsOptional() @IsString() keyword?: string
  @IsOptional() @IsString() deviceId?: string
  @IsOptional() @IsString() status?: string
  @IsOptional() @IsString() priority?: string
  @IsOptional() @IsString() assignee?: string
}

export class MaintenancePayloadDto {
  @IsNotEmpty() @IsString() title!: string
  @IsNotEmpty() @IsString() deviceId!: string
  @IsNotEmpty() @IsString() type!: string
  @IsNotEmpty() @IsString() assignee!: string
  @IsIn(['紧急', '高', '中', '低']) priority!: '紧急' | '高' | '中' | '低'
  @IsNotEmpty() @IsString() planDate!: string
  @IsString() description!: string
}

export class MaintenanceUpdateDto extends MaintenancePayloadDto {
  @IsNotEmpty() @IsString() id!: string
}

export class MaintenanceStatusDto {
  @IsNotEmpty() @IsString() id!: string
  @IsIn(['待处理', '处理中', '已完成', '已关闭']) status!: '待处理' | '处理中' | '已完成' | '已关闭'
}
