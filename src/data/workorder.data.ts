/** 工单数据仓库：筛选下推到数据库 where，数据落 SQLite，重启不丢。 */
import { Prisma, type WorkOrder as WorkOrderRow } from '@prisma/client'
import { BizError } from '../common/filters/all-exception.filter'
import { prisma } from '../database/prisma.client'
import type {
  Attachment, WorkOrder, WorkOrderQuery, WorkOrderPayload, WorkOrderUpdatePayload, PageParams, PageResult,
} from '../types/business.types'

/** attachments 在库中以 JSON 字符串存储，损坏或旧数据时兜底为空数组 */
function parseAttachments(raw: string | null | undefined): Attachment[] {
  if (!raw) return []
  try {
    const value: unknown = JSON.parse(raw)
    return Array.isArray(value) ? value as Attachment[] : []
  } catch {
    return []
  }
}

/** 把数据库字符串字段收敛为前端约定的联合类型 */
function toWorkOrder(row: WorkOrderRow): WorkOrder {
  return {
    id: row.id,
    name: row.name,
    product: row.product,
    line: row.line,
    qty: row.qty,
    done: row.done,
    status: row.status as WorkOrder['status'],
    priority: row.priority as WorkOrder['priority'],
    owner: row.owner,
    planEnd: row.planEnd,
    attachments: parseAttachments(row.attachments),
  }
}

/** 筛选条件下推到 where，全量接口与分页接口共用，保证两处筛选口径一致。 */
function buildWorkOrderWhere(q: WorkOrderQuery): Prisma.WorkOrderWhereInput {
  const where: Prisma.WorkOrderWhereInput = {}
  if (q.no) where.id = { contains: q.no }
  if (q.name) where.name = { contains: q.name }
  if (q.line) where.line = q.line
  if (q.status) where.status = q.status
  if (q.priority) where.priority = q.priority
  if (q.startDate || q.endDate) {
    where.planEnd = {
      ...(q.startDate ? { gte: q.startDate } : {}),
      ...(q.endDate ? { lte: q.endDate } : {}),
    }
  }
  return where
}

/** 日期存 YYYY-MM-DD，字符串比较等价于时间序；按工单号排序保持 seed 顺序。 */
export async function getWorkOrders(q: WorkOrderQuery = {}): Promise<WorkOrder[]> {
  const rows = await prisma.workOrder.findMany({ where: buildWorkOrderWhere(q), orderBy: { id: 'asc' } })
  return rows.map(toWorkOrder)
}

/** 列表分页：筛选下推 where，skip/take 只取当前页，count 单独统计筛选后总数。 */
export async function getWorkOrdersPage(q: WorkOrderQuery & PageParams): Promise<PageResult<WorkOrder>> {
  const where = buildWorkOrderWhere(q)
  const [rows, total] = await Promise.all([
    prisma.workOrder.findMany({
      where,
      orderBy: { id: 'asc' },
      skip: (q.page - 1) * q.pageSize,
      take: q.pageSize,
    }),
    prisma.workOrder.count({ where }),
  ])
  return { list: rows.map(toWorkOrder), total }
}

/** 按编号查询单条工单，不存在返回 null（页面据此显示"工单不存在"）。 */
export async function getWorkOrder(id: string): Promise<WorkOrder | null> {
  const row = await prisma.workOrder.findUnique({ where: { id } })
  return row ? toWorkOrder(row) : null
}

const pad4 = (value: number) => String(value).padStart(4, '0')

/** 新建/编辑共用的字段归一化：去首尾空格、附件序列化，仅 done 由调用方决定 */
function normalizedFields(payload: WorkOrderPayload, done: number) {
  return {
    name: payload.name.trim(),
    product: payload.product.trim(),
    line: payload.line,
    qty: payload.qty,
    done,
    status: payload.status,
    priority: payload.priority,
    owner: payload.owner.trim(),
    planEnd: payload.planEnd,
    attachments: JSON.stringify(payload.attachments ?? []),
  }
}

/** 新建工单：编号 WO-YYYY-NNNN，按当年已有工单最大序号递增；进度初始为 0。 */
export async function createWorkOrder(payload: WorkOrderPayload): Promise<WorkOrder> {
  const year = new Date().getFullYear()
  const prefix = `WO-${year}-`
  const rows = await prisma.workOrder.findMany({
    where: { id: { startsWith: prefix } },
    select: { id: true },
  })
  const maxSeq = rows.reduce((max, row) => {
    const seq = Number(row.id.slice(prefix.length))
    return Number.isNaN(seq) ? max : Math.max(max, seq)
  }, 0)

  const row = await prisma.workOrder.create({
    data: { id: `${prefix}${pad4(maxSeq + 1)}`, ...normalizedFields(payload, 0) },
  })
  return toWorkOrder(row)
}

/** 编辑工单：编号不可改；完成数不得大于计划数。返回更新后的完整列表。 */
export async function updateWorkOrder(payload: WorkOrderUpdatePayload): Promise<WorkOrder[]> {
  const existing = await prisma.workOrder.findUnique({ where: { id: payload.id } })
  if (!existing) throw new BizError('工单不存在')
  if (payload.done > payload.qty) throw new BizError('完成数不能大于计划数量')

  await prisma.workOrder.update({
    where: { id: payload.id },
    data: normalizedFields(payload, payload.done),
  })
  return getWorkOrders()
}

/** CSV 导入：工单号已存在则覆盖，返回写入条数。 */
export async function upsertWorkOrders(orders: WorkOrder[]): Promise<number> {
  for (const order of orders) {
    await prisma.workOrder.upsert({
      where: { id: order.id },
      create: {
        id: order.id, name: order.name, product: order.product, line: order.line,
        qty: order.qty, done: order.done, status: order.status,
        priority: order.priority, owner: order.owner, planEnd: order.planEnd,
        attachments: JSON.stringify(order.attachments ?? []),
      },
      update: {
        name: order.name, product: order.product, line: order.line,
        qty: order.qty, done: order.done, status: order.status,
        priority: order.priority, owner: order.owner, planEnd: order.planEnd,
      },
    })
  }
  return orders.length
}
