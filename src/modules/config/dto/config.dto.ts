import { IsBoolean, IsIn, IsInt, IsNotEmpty, IsOptional, IsString } from 'class-validator'

const GROUPS = ['生产', '质量', '设备', '系统'] as const
const VALUE_TYPES = ['string', 'number', 'boolean'] as const

export class ParamQueryDto {
  @IsOptional() @IsString() group?: string
}

export class ParamDto {
  @IsString() @IsNotEmpty() key: string
  @IsString() @IsNotEmpty() name: string
  @IsIn(GROUPS) group: typeof GROUPS[number]
  @IsString() value: string
  @IsIn(VALUE_TYPES) valueType: typeof VALUE_TYPES[number]
  @IsString() description: string
}

export class DictQueryDto {
  @IsOptional() @IsString() type?: string
}

export class DictDto {
  @IsString() @IsNotEmpty() type: string
  @IsString() @IsNotEmpty() label: string
  @IsString() @IsNotEmpty() value: string
  @IsInt() sortOrder: number
  @IsBoolean() enabled: boolean
  @IsString() remark: string
}

export class DictUpdateDto extends DictDto {
  @IsInt() id: number
}

export class NoticeDto {
  @IsString() @IsNotEmpty() event: string
  @IsString() @IsNotEmpty() channel: string
  @IsBoolean() enabled: boolean
  @IsString() receivers: string
  @IsString() template: string
}

export class NoticeUpdateDto extends NoticeDto {
  @IsString() @IsNotEmpty() id: string
}
