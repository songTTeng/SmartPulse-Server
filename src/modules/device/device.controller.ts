import { Body, Controller, Get, Post, Query } from '@nestjs/common'
import {
  changeDeviceStatus, createDevice, getDeviceMonitor, getDevices, updateDevice,
} from '../../data/device.data'
import {
  DevicePayloadDto, DeviceQueryDto, DeviceStatusDto, DeviceUpdateDto,
} from './dto/device.dto'

/** 设备台账与运行监控：写操作落库，监控读数每次请求生成快照。 */
@Controller('devices')
export class DeviceController {
  @Get()
  list(@Query() query: DeviceQueryDto) {
    return getDevices(query)
  }

  @Get('monitor')
  monitor() {
    return getDeviceMonitor()
  }

  @Post('create')
  create(@Body() payload: DevicePayloadDto) {
    return createDevice(payload)
  }

  @Post('update')
  update(@Body() payload: DeviceUpdateDto) {
    return updateDevice(payload)
  }

  @Post('status')
  changeStatus(@Body() payload: DeviceStatusDto) {
    return changeDeviceStatus(payload)
  }
}
