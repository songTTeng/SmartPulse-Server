import { IsArray, IsNotEmpty, IsOptional, IsString } from 'class-validator'

export class RoleMenuDto {
  @IsString() @IsNotEmpty() id: string
  @IsArray() @IsString({ each: true }) menuKeys: string[]
}

export class RoleDto {
  @IsString() @IsNotEmpty() name: string
  @IsString() @IsOptional() desc: string
}

export class RoleUpdateDto extends RoleDto {
  @IsString() @IsNotEmpty() id: string
}
