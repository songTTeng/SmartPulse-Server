import { Body, Controller, Get, Post, Query } from '@nestjs/common'
import {
  getChecks, createCheck, updateCheck, changeCheckResult, traceBatch,
} from '../../data/quality.data'
import { QualityQueryDto, QualityDto, QualityUpdateDto, QualityResultDto } from './dto/quality.dto'

@Controller('quality')
export class QualityController {
  @Get('checks')
  list(@Query() q: QualityQueryDto) { return getChecks(q) }

  @Get('trace')
  trace(@Query('batch') batch: string) { return traceBatch(batch) }

  @Post('checks/create')
  create(@Body() payload: QualityDto) { return createCheck(payload) }

  @Post('checks/update')
  update(@Body() payload: QualityUpdateDto) { return updateCheck(payload) }

  @Post('checks/result')
  changeResult(@Body() payload: QualityResultDto) { return changeCheckResult(payload) }
}
