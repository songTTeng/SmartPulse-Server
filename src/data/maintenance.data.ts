/** 维保工单仓库：查询 / 新建 / 编辑 / 状态流转全部落 SQLite，规则与前端 mock 一致。 */
import { Prisma, type MaintenanceOrder as MaintenanceRow } from '@prisma/client'
import { BizError } from '../common/filters/all-exception.filter'
import { prisma } from '../database/prisma.client'
import type {
  MaintenanceOrder, MaintenanceQuery, MaintenancePayload,
  MaintenanceStatus, MaintenanceStatusPayload,
} from '../types/business.types'

type MaintenanceUpdatePayload = MaintenancePayload & { id: string }

function toOrder(row: MaintenanceRow): MaintenanceOrder {
  return {
    id: row.id,
    title: row.title,
    deviceId: row.deviceId,
    deviceName: row.deviceName,
    type: row.type,
    assignee: row.assignee,
    priority: row.priority as MaintenanceOrder['priority'],
    status: row.status as MaintenanceStatus,
    planDate: row.planDate,
    finishDate: row.finishDate,
    description: row.description,
    createdAt: row.createdAt,
  }
}

const nextStatuses: Record<MaintenanceStatus, MaintenanceStatus[]> = {
  待处理: ['处理中', '已关闭'],
  处理中: ['已完成', '已关闭'],
  已完成: ['已关闭'],
  已关闭: ['待处理'],
}

const pad = (v: number) => String(v).padStart(2, '0')
const pad4 = (v: number) => String(v).padStart(4, '0')
const dayLabel = () => {
  const d = new Date()
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export async function getMaintenanceOrders(q: MaintenanceQuery = {}): Promise<MaintenanceOrder[]> {
  const where: Prisma.MaintenanceOrderWhereInput = {}
  const text = q.keyword?.trim().toLowerCase()
  if (text) {
    where.OR = [
      { id: { contains: text } },
      { title: { contains: text } },
      { deviceName: { contains: text } },
    ]
  }
  if (q.deviceId) where.deviceId = q.deviceId
  if (q.status) where.status = q.status
  if (q.priority) where.priority = q.priority
  if (q.assignee) where.assignee = q.assignee
  const rows = await prisma.maintenanceOrder.findMany({ where, orderBy: { createdAt: 'desc' } })
  return rows.map(toOrder)
}

/** 设备名称在开单时快照，后续台账改名不影响历史工单 */
export async function createMaintenanceOrder(payload: MaintenancePayload): Promise<MaintenanceOrder> {
  const device = await prisma.device.findUnique({ where: { id: payload.deviceId }, select: { id: true, name: true } })
  if (!device) throw new BizError('关联设备不存在')

  const prefix = `MT-${new Date().getFullYear()}-`
  const count = await prisma.maintenanceOrder.count({ where: { id: { startsWith: prefix } } })
  const row = await prisma.maintenanceOrder.create({
    data: {
      id: `${prefix}${pad4(count + 1)}`,
      title: payload.title.trim(),
      deviceId: device.id,
      deviceName: device.name,
      type: payload.type,
      assignee: payload.assignee,
      priority: payload.priority,
      status: '待处理',
      planDate: payload.planDate,
      finishDate: '',
      description: payload.description.trim(),
      createdAt: dayLabel(),
    },
  })
  return toOrder(row)
}

export async function updateMaintenanceOrder(payload: MaintenanceUpdatePayload): Promise<MaintenanceOrder[]> {
  const current = await prisma.maintenanceOrder.findUnique({ where: { id: payload.id } })
  if (!current) throw new BizError('维保工单不存在')
  if (current.status === '已完成' || current.status === '已关闭') throw new BizError('已结束的工单不能编辑')

  const { id, ...data } = payload
  await prisma.maintenanceOrder.update({ where: { id }, data })
  return getMaintenanceOrders()
}

/** 完成 / 关闭时写入实际完成日期，重新打开则清空 */
export async function updateMaintenanceStatus(payload: MaintenanceStatusPayload): Promise<MaintenanceOrder[]> {
  const current = await prisma.maintenanceOrder.findUnique({ where: { id: payload.id } })
  if (!current) throw new BizError('维保工单不存在')
  if (!nextStatuses[current.status as MaintenanceStatus].includes(payload.status)) {
    throw new BizError(`不能从「${current.status}」变为「${payload.status}」`)
  }

  const finishDate = payload.status === '已完成' || payload.status === '已关闭'
    ? current.finishDate || dayLabel()
    : ''
  await prisma.maintenanceOrder.update({
    where: { id: payload.id },
    data: { status: payload.status, finishDate },
  })
  return getMaintenanceOrders()
}
