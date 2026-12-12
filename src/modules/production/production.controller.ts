import { Controller, Get } from '@nestjs/common'
import { getProduction } from '../../data/production.data'

@Controller('production')
export class ProductionController {
  @Get('overview')
  overview() {
    return getProduction()
  }
}
