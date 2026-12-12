import { Body, Controller, Get, Post, Query } from '@nestjs/common'
import {
  getParams, saveParam, deleteParam,
  getDicts, createDict, updateDict, deleteDict,
  getNotices, createNotice, updateNotice, deleteNotice,
} from '../../data/config.data'
import {
  ParamQueryDto, ParamDto, DictQueryDto, DictDto, DictUpdateDto,
  NoticeDto, NoticeUpdateDto,
} from './dto/config.dto'

@Controller('params')
export class ParamController {
  @Get()
  list(@Query() q: ParamQueryDto) { return getParams(q.group) }

  @Post('save')
  save(@Body() payload: ParamDto) { return saveParam(payload) }

  @Post('delete')
  remove(@Body('key') key: string) { return deleteParam(key) }
}

@Controller('dicts')
export class DictController {
  @Get()
  list(@Query() q: DictQueryDto) { return getDicts(q.type) }

  @Post('create')
  create(@Body() payload: DictDto) { return createDict(payload) }

  @Post('update')
  update(@Body() payload: DictUpdateDto) { return updateDict(payload) }

  @Post('delete')
  remove(@Body('id') id: number) { return deleteDict(Number(id)) }
}

@Controller('notices')
export class NoticeController {
  @Get()
  list() { return getNotices() }

  @Post('create')
  create(@Body() payload: NoticeDto) { return createNotice(payload) }

  @Post('update')
  update(@Body() payload: NoticeUpdateDto) { return updateNotice(payload) }

  @Post('delete')
  remove(@Body('id') id: string) { return deleteNotice(id) }
}
