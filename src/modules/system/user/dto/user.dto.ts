import { IsNotEmpty, IsString } from 'class-validator'

export class UserRoleDto {
  @IsString() @IsNotEmpty() id: string
  @IsString() @IsNotEmpty() roleId: string
}

export class SwitchUserDto {
  @IsString() @IsNotEmpty() id: string
}
