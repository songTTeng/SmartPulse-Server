import { IsArray, IsBoolean, IsIn, IsInt, IsNotEmpty, IsOptional, IsString, Matches } from 'class-validator'

export class MenuUpdateDto {
  @IsString() @IsNotEmpty() key: string
  @IsString() @IsNotEmpty() title: string
  @IsInt() order: number
  @IsBoolean() enabled: boolean
  @IsOptional() @IsString() parentKey?: string
}

export class MenuCreateDto {
  @Matches(/^[A-Za-z][A-Za-z0-9]*$/, { message: '菜单标识只能使用字母和数字，且以字母开头' })
  key: string
  @IsString() @IsNotEmpty() title: string
  @IsString() parentKey: string
  @IsIn(['group', 'item']) type: 'group' | 'item'
}

export class MenuReorderDto {
  @IsArray() @IsString({ each: true }) keys: string[]
}
