import { IsOptional, IsString } from 'class-validator'

/** 与前端 PlanQuery 一致，导出接口的筛选参数全部可选 */
export class PlanQueryDto {
  @IsOptional() @IsString() keyword?: string
  @IsOptional() @IsString() line?: string
  @IsOptional() @IsString() status?: string
  @IsOptional() @IsString() priority?: string
  @IsOptional() @IsString() startDate?: string
  @IsOptional() @IsString() endDate?: string
}
