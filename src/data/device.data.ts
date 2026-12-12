/**
 * 设备仓库：台账增删改查落库，运行监控读数按请求生成快照。
 * 监控的设备状态取自台账（持久化），负载/温度/振动是即时读数，所以不被保存。
 */
import { Prisma, type Device as DeviceRow } from '@prisma/client'
import { BizError } from '../common/filters/all-exception.filter'
import { prisma } from '../database/prisma.client'
import type {
  Device, DeviceQuery, DevicePayload, DeviceState, DeviceMonitor,
} from '../types/business.types'

type DeviceUpdatePayload = DevicePayload & { id: string }

function toDevice(row: DeviceRow): Device {
  return {
    id: row.id,
    name: row.name,
    code: row.code,
    type: row.type,
    workshop: row.workshop,
    line: row.line,
    model: row.model,
    vendor: row.vendor,
    installedAt: row.installedAt,
    status: row.status as DeviceState,
    owner: row.owner,
    runtimeHours: row.runtimeHours,
    health: row.health,
    load: row.load,
    temperature: row.temperature,
    vibration: row.vibration,
    lastMaintenance: row.lastMaintenance,
  }
}

const pad4 = (n: number) => String(n).padStart(4, '0')

export async function getDevices(q: DeviceQuery = {}): Promise<Device[]> {
  const where: Prisma.DeviceWhereInput = {}
  const text = q.keyword?.trim().toLowerCase()
  if (text) {
    where.OR = [
      { name: { contains: text } },
      { code: { contains: text } },
      { model: { contains: text } },
    ]
  }
  if (q.workshop) where.workshop = q.workshop
  if (q.line) where.line = q.line
  if (q.type) where.type = q.type
  if (q.status) where.status = q.status
  const rows = await prisma.device.findMany({ where, orderBy: { id: 'asc' } })
  return rows.map(toDevice)
}

/** 编号按已有数量递增，续号时跳过可能存在的历史编号 */
async function nextDeviceId(): Promise<string> {
  let index = (await prisma.device.count()) + 1
  while (await prisma.device.findUnique({ where: { id: `EQ-${pad4(index)}` }, select: { id: true } })) {
    index++
  }
  return `EQ-${pad4(index)}`
}

export async function createDevice(payload: DevicePayload): Promise<Device> {
  const row = await prisma.device.create({
    data: {
      id: await nextDeviceId(),
      ...payload,
      runtimeHours: 0,
      health: 100,
      load: 0,
      temperature: 26,
      vibration: 0.4,
    },
  })
  return toDevice(row)
}

export async function updateDevice(payload: DeviceUpdatePayload): Promise<Device[]> {
  if (!await prisma.device.findUnique({ where: { id: payload.id }, select: { id: true } })) {
    throw new BizError('设备不存在')
  }
  const { id, ...data } = payload
  await prisma.device.update({ where: { id }, data })
  return getDevices()
}

/** 停用设备时负载归零，恢复运行由监控快照重新生成读数 */
export async function changeDeviceStatus(payload: { id: string; status: DeviceState }): Promise<Device[]> {
  if (!await prisma.device.findUnique({ where: { id: payload.id }, select: { id: true } })) {
    throw new BizError('设备不存在')
  }
  await prisma.device.update({
    where: { id: payload.id },
    data: { status: payload.status, ...(payload.status === '停用' ? { load: 0 } : {}) },
  })
  return getDevices()
}

/** 每次请求推进一次即时读数，让监控页刷新能看到变化；不写库 */
export async function getDeviceMonitor(): Promise<DeviceMonitor> {
  const devices = await getDevices()
  const now = new Date().toTimeString().slice(0, 8)
  const alerts: DeviceMonitor['alerts'] = []

  const items = devices.filter((device) => device.status !== '停用').map((device) => {
    const running = device.status === '运行'
    const load = running
      ? Math.min(99, Math.max(35, Math.round(device.load * 0.5 + 40 + Math.random() * 25)))
      : Math.round(4 + Math.random() * 12)
    const temperature = Number((running ? 46 + load * 0.34 + Math.random() * 5 : 27 + Math.random() * 4).toFixed(1))
    const vibration = Number((running ? 0.7 + load * 0.022 + Math.random() * 0.4 : 0.2 + Math.random() * 0.3).toFixed(2))

    if (device.status === '故障') {
      alerts.push({ id: device.id, time: now, device: device.name, text: '设备处于故障状态，请安排维保', level: 'danger' })
    } else if (temperature > 75) {
      alerts.push({ id: device.id, time: now, device: device.name, text: `温度 ${temperature}℃ 超过阈值`, level: 'danger' })
    } else if (vibration > 2.4) {
      alerts.push({ id: device.id, time: now, device: device.name, text: `振动 ${vibration} mm/s 偏高`, level: 'warn' })
    }
    if (device.health < 60) {
      alerts.push({ id: `${device.id}-health`, time: now, device: device.name, text: `健康度 ${device.health}% 偏低`, level: 'warn' })
    }

    return {
      id: device.id, name: device.name, code: device.code,
      workshop: device.workshop, line: device.line, status: device.status,
      load, temperature, vibration, health: device.health,
      runtimeHours: device.runtimeHours, updatedAt: now,
    }
  })

  return {
    summary: [
      { label: '接入设备', value: devices.length, color: '#2ce3ff' },
      { label: '运行中', value: items.filter((item) => item.status === '运行').length, color: '#36e0a8' },
      { label: '告警设备', value: alerts.length, color: '#ff5470' },
      { label: '平均负载', value: items.length ? Math.round(items.reduce((sum, item) => sum + item.load, 0) / items.length) : 0, color: '#ffb547' },
    ],
    items,
    alerts: alerts.slice(0, 8),
  }
}
