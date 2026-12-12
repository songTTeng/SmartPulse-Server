import { Controller, Get } from '@nestjs/common'
import { getDashboard } from '../../data/dashboard.data'

@Controller('dashboard')
export class DashboardController {
  @Get()
  overview() {
    return getDashboard()
  }
}
