import { Module } from '@nestjs/common'
import { DatabaseModule } from './database/database.module'
import { AuthModule } from './modules/auth/auth.module'
import { DashboardModule } from './modules/dashboard/dashboard.module'
import { FileModule } from './modules/file/file.module'
import { HomeModule } from './modules/home/home.module'
import { PlanModule } from './modules/plan/plan.module'
import { ProductionModule } from './modules/production/production.module'
import { TaskModule } from './modules/task/task.module'
import { MenuModule } from './modules/system/menu/menu.module'
import { RoleModule } from './modules/system/role/role.module'
import { UserModule } from './modules/system/user/user.module'
import { WorkOrderModule } from './modules/workorder/workorder.module'

@Module({
  imports: [
    DatabaseModule,
    AuthModule, DashboardModule, HomeModule,
    ProductionModule, WorkOrderModule,
    PlanModule, TaskModule,
    FileModule, MenuModule, RoleModule, UserModule,
  ],
})
export class AppModule {}
