import { IsArray, IsNotEmpty, IsString } from 'class-validator'

export class RoleMenuDto {
  @IsString() @IsNotEmpty() id: string
  @IsArray() @IsString({ each: true }) menuKeys: string[]
}
