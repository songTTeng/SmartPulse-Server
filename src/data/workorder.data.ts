/** 工单数据仓库：筛选下推到数据库 where，数据落 SQLite，重启不丢。 */
import { Prisma, type WorkOrder as WorkOrderRow } from '@prisma/client'
import { prisma } from '../database/prisma.client'
import type { WorkOrder, WorkOrderQuery } from '../types/business.types'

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
  }
}

/** 日期存 YYYY-MM-DD，字符串比较等价于时间序；按工单号排序保持 seed 顺序。 */
export async function getWorkOrders(q: WorkOrderQuery = {}): Promise<WorkOrder[]> {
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
  const rows = await prisma.workOrder.findMany({ where, orderBy: { id: 'asc' } })
  return rows.map(toWorkOrder)
}

/** CSV 导入：工单号已存在则覆盖，返回写入条数。 */
export async function upsertWorkOrders(orders: WorkOrder[]): Promise<number> {
  for (const order of orders) {
    await prisma.workOrder.upsert({
      where: { id: order.id },
      create: order,
      update: {
        name: order.name, product: order.product, line: order.line,
        qty: order.qty, done: order.done, status: order.status,
        priority: order.priority, owner: order.owner, planEnd: order.planEnd,
      },
    })
  }
  return orders.length
}
