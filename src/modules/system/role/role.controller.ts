import { Body, Controller, Get, Post } from '@nestjs/common'
import { getRoles, saveRoleMenus } from '../../../data/system.data'
import { RoleMenuDto } from './dto/role.dto'

@Controller('roles')
export class RoleController {
  @Get()
  list() { return getRoles() }

  @Post('menus')
  updateMenus(@Body() payload: RoleMenuDto) { return saveRoleMenus(payload) }
}
