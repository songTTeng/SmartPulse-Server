import { Body, Controller, Get, Post } from '@nestjs/common'
import {
  createMenu, getMenus, reorderMenus, resetMenus, updateMenu,
} from '../../../data/system.data'
import { MenuCreateDto, MenuReorderDto, MenuUpdateDto } from './dto/menu.dto'

@Controller('menus')
export class MenuController {
  @Get()
  list() { return getMenus() }

  @Post('create')
  create(@Body() payload: MenuCreateDto) { return createMenu(payload) }

  @Post('update')
  update(@Body() payload: MenuUpdateDto) { return updateMenu(payload) }

  @Post('reorder')
  reorder(@Body() payload: MenuReorderDto) { return reorderMenus(payload.keys) }

  @Post('reset')
  reset() { return resetMenus() }
}
