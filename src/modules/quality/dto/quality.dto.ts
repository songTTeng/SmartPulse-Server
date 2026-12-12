import {
  IsIn, IsInt, IsNotEmpty, IsOptional, IsString, Min,
} from 'class-validator'

const RESULTS = ['合格', '返工', '报废'] as const
const STAGES = ['来料', '首件', '巡检', '终检'] as const

export class QualityQueryDto {
  @IsOptional() @IsString() keyword?: string
  @IsOptional() @IsString() batch?: string
  @IsOptional() @IsString() result?: string
  @IsOptional() @IsString() stage?: string
  @IsOptional() @IsString() line?: string
}

export class QualityDto {
  @IsString() @IsNotEmpty() batch: string
  @IsString() @IsNotEmpty() product: string
  @IsString() line: string
  @IsString() workOrder: string
  @IsIn(STAGES) stage: typeof STAGES[number]
  @IsString() inspector: string
  @IsIn(RESULTS) result: typeof RESULTS[number]
  @IsInt() @Min(0) samples: number
  @IsInt() @Min(0) defects: number
  @IsString() defectType: string
  @IsString() remark: string
}

export class QualityUpdateDto extends QualityDto {
  @IsString() @IsNotEmpty() id: string
}

export class QualityResultDto {
  @IsString() @IsNotEmpty() id: string
  @IsIn(RESULTS) result: typeof RESULTS[number]
}
