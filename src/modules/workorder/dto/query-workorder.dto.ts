import { Type } from 'class-transformer'
import { IsInt, IsOptional, IsString, Max, Min } from 'class-validator'

/** 与前端 WorkOrderQuery 一致，全部可选 */
export class QueryWorkOrderDto {
  @IsOptional() @IsString() no?: string
  @IsOptional() @IsString() name?: string
  @IsOptional() @IsString() line?: string
  @IsOptional() @IsString() status?: string
  @IsOptional() @IsString() priority?: string
  @IsOptional() @IsString() startDate?: string
  @IsOptional() @IsString() endDate?: string
}

/** 列表分页入参：继承筛选条件，page/pageSize 由 query string 转成数字并约束范围 */
export class QueryWorkOrderPageDto extends QueryWorkOrderDto {
  @Type(() => Number) @IsInt() @Min(1) page: number = 1
  @Type(() => Number) @IsInt() @Min(1) @Max(100) pageSize: number = 10
}
