import { Controller, Get } from '@nestjs/common'
import { getHomeRealtime } from '../../data/home.data'

@Controller('home')
export class HomeController {
  @Get('realtime')
  realtime() {
    return getHomeRealtime()
  }
}
