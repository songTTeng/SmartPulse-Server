import { IsOptional, IsString } from 'class-validator'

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
