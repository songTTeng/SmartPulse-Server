import { Module } from '@nestjs/common'
import { DatabaseModule } from './database/database.module'
import { AuthModule } from './modules/auth/auth.module'
import { ConfigModule } from './modules/config/config.module'
import { DashboardModule } from './modules/dashboard/dashboard.module'
import { DeviceModule } from './modules/device/device.module'
import { EnergyModule } from './modules/energy/energy.module'
import { QualityModule } from './modules/quality/quality.module'
import { FileModule } from './modules/file/file.module'
import { MaintenanceModule } from './modules/maintenance/maintenance.module'
import { HomeModule } from './modules/home/home.module'
import { PlanModule } from './modules/plan/plan.module'
import { ProductionModule } from './modules/production/production.module'
import { TaskModule } from './modules/task/task.module'
import { MenuModule } from './modules/system/menu/menu.module'
import { RoleModule } from './modules/system/role/role.module'
import { UserModule } from './modules/system/user/user.module'
import { WorkOrderModule } from './modules/workorder/workorder.module'
import { AgentModule } from './modules/agent/agent.module'

@Module({
  imports: [
    DatabaseModule,
    AuthModule, DashboardModule, HomeModule,
    ProductionModule, WorkOrderModule,
    PlanModule, TaskModule,
    DeviceModule, MaintenanceModule, EnergyModule,
    QualityModule, ConfigModule,
    FileModule, MenuModule, RoleModule, UserModule,
    AgentModule,
  ],
})
export class AppModule {}
