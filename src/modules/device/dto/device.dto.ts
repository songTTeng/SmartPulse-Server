import { IsIn, IsNotEmpty, IsOptional, IsString } from 'class-validator'

export class DeviceQueryDto {
  @IsOptional() @IsString() keyword?: string
  @IsOptional() @IsString() workshop?: string
  @IsOptional() @IsString() line?: string
  @IsOptional() @IsString() type?: string
  @IsOptional() @IsString() status?: string
}

export class DevicePayloadDto {
  @IsNotEmpty() @IsString() name!: string
  @IsNotEmpty() @IsString() code!: string
  @IsNotEmpty() @IsString() type!: string
  @IsNotEmpty() @IsString() workshop!: string
  @IsNotEmpty() @IsString() line!: string
  @IsNotEmpty() @IsString() model!: string
  @IsNotEmpty() @IsString() vendor!: string
  @IsNotEmpty() @IsString() installedAt!: string
  @IsIn(['运行', '待机', '故障', '停用']) status!: '运行' | '待机' | '故障' | '停用'
  @IsNotEmpty() @IsString() owner!: string
  @IsString() lastMaintenance!: string
}

export class DeviceUpdateDto extends DevicePayloadDto {
  @IsNotEmpty() @IsString() id!: string
}

export class DeviceStatusDto {
  @IsNotEmpty() @IsString() id!: string
  @IsIn(['运行', '待机', '故障', '停用']) status!: '运行' | '待机' | '故障' | '停用'
}
