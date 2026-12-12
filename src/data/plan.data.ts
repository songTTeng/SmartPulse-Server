/**
 * 生产计划数据仓库（Prisma 版）。
 *
 * 对齐前端 src/api/mock/data.ts 的 fetchPlans：
 * 计划本身不含 taskId 字段——它由"当前未取消的派发任务"实时推导。
 * 一个计划最多对应一个有效任务，取消的任务不再占用计划，
 * 因此在查询层把"未取消任务"按 planId 建立映射，回填到每条计划的 taskId 上。
 */
import { Prisma, type ProductionPlan as PlanRow } from '@prisma/client'
import { prisma } from '../database/prisma.client'
import type { ProductionPlan, PlanQuery } from '../types/business.types'

function toPlan(row: PlanRow, activeTaskId?: string): ProductionPlan {
  return {
    id: row.id,
    title: row.title,
    product: row.product,
    line: row.line,
    qty: row.qty,
    done: row.done,
    status: row.status as ProductionPlan['status'],
    priority: row.priority as ProductionPlan['priority'],
    owner: row.owner,
    planStart: row.planStart,
    planEnd: row.planEnd,
    // 无任务时为 undefined，JSON 序列化会自动省略该字段
    taskId: activeTaskId,
  }
}

/**
 * 查询计划看板列表。
 * 筛选条件（keyword/line/status/priority/日期范围）下推到数据库 where；
 * taskId 通过一次任务查询批量推导，避免 N+1。
 */
export async function getPlans(q: PlanQuery = {}): Promise<ProductionPlan[]> {
  const where: Prisma.ProductionPlanWhereInput = {}
  const text = q.keyword?.trim().toLowerCase()
  if (text) {
    where.OR = [
      { id: { contains: text } },
      { title: { contains: text } },
      { product: { contains: text } },
    ]
  }
  if (q.line) where.line = q.line
  if (q.status) where.status = q.status
  if (q.priority) where.priority = q.priority
  if (q.startDate || q.endDate) {
    where.planEnd = {
      ...(q.startDate ? { gte: q.startDate } : {}),
      ...(q.endDate ? { lte: q.endDate } : {}),
    }
  }

  const [rows, activeTasks] = await Promise.all([
    prisma.productionPlan.findMany({ where, orderBy: { id: 'asc' } }),
    // 只取未取消任务，按 planId 建映射——与前端 fetchPlans 的 active 逻辑一致
    prisma.dispatchTask.findMany({
      where: { status: { not: '已取消' } },
      select: { id: true, planId: true },
    }),
  ])
  const active = new Map(activeTasks.map((t) => [t.planId, t.id] as const))
  return rows.map((row) => toPlan(row, active.get(row.id)))
}
