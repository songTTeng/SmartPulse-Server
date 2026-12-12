import { Body, Controller, Get, Post } from '@nestjs/common'
import {
  getRoles, saveRoleMenus, createRole, updateRole, deleteRole,
} from '../../../data/system.data'
import { RoleMenuDto, RoleDto, RoleUpdateDto } from './dto/role.dto'

@Controller('roles')
export class RoleController {
  @Get()
  list() { return getRoles() }

  @Post('menus')
  updateMenus(@Body() payload: RoleMenuDto) { return saveRoleMenus(payload) }

  @Post('create')
  create(@Body() payload: RoleDto) { return createRole(payload) }

  @Post('update')
  update(@Body() payload: RoleUpdateDto) { return updateRole(payload) }

  @Post('delete')
  remove(@Body('id') id: string) { return deleteRole(id) }
}
