import { Controller, Get, Query } from '@nestjs/common'
import { getEnergyAnalysis, getEnergyFlow, getEnergyOverview } from '../../data/energy.data'
import { EnergyQueryDto } from './dto/energy.dto'

/** 能耗总览取近 14 天固定窗口，能耗分析按传入条件聚合。 */
@Controller('energy')
export class EnergyController {
  @Get('overview')
  overview() {
    return getEnergyOverview()
  }

  @Get('analysis')
  analysis(@Query() query: EnergyQueryDto) {
    return getEnergyAnalysis(query)
  }

  @Get('flow')
  flow(@Query() query: EnergyQueryDto) {
    return getEnergyFlow(query)
  }
}
