import { Body, Controller, Get, Post } from '@nestjs/common'
import {
  changeUserRole, getCurrentUser, getUsers, resetAccess, switchCurrentUser,
} from '../../../data/system.data'
import { SwitchUserDto, UserRoleDto } from './dto/user.dto'

@Controller()
export class UserController {
  @Get('users')
  list() { return getUsers() }

  @Get('user/current')
  current() { return getCurrentUser() }

  @Post('users/role')
  changeRole(@Body() payload: UserRoleDto) { return changeUserRole(payload) }

  @Post('user/switch')
  switch(@Body() payload: SwitchUserDto) { return switchCurrentUser(payload.id) }

  @Post('access/reset')
  reset() { return resetAccess() }
}
