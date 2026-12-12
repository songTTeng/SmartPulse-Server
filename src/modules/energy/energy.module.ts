import { Module } from '@nestjs/common'
import { EnergyController } from './energy.controller'

@Module({ controllers: [EnergyController] })
export class EnergyModule {}
