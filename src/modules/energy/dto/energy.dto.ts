import { IsOptional, IsString } from 'class-validator'

/** 能耗分析 / 导出共用的筛选参数 */
export class EnergyQueryDto {
  @IsOptional() @IsString() startDate?: string
  @IsOptional() @IsString() endDate?: string
  @IsOptional() @IsString() workshop?: string
  @IsOptional() @IsString() type?: string
}
