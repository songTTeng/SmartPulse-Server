/** 派发任务仓库：列表按创建时间倒序，新建/编辑/状态流转规则与前端 mock 一致。 */
import { Prisma, type DispatchTask as TaskRow } from '@prisma/client'
import { BizError } from '../common/filters/all-exception.filter'
import { prisma } from '../database/prisma.client'
import type {
  DispatchTask, TaskQuery, TaskDispatchPayload, TaskUpdatePayload, TaskStatusPayload,
  DispatchStatus, PageParams, PageResult,
} from '../types/business.types'

function toTask(row: TaskRow): DispatchTask {
  return {
    id: row.id,
    planId: row.planId,
    title: row.title,
    line: row.line,
    assignee: row.assignee,
    priority: row.priority as DispatchTask['priority'],
    deadline: row.deadline,
    status: row.status as DispatchStatus,
    progress: row.progress,
    remark: row.remark,
    createdAt: row.createdAt,
  }
}

/** 筛选条件下推到 where，全量接口与分页接口共用，保证两处筛选口径一致。 */
function buildTaskWhere(q: TaskQuery): Prisma.DispatchTaskWhereInput {
  const where: Prisma.DispatchTaskWhereInput = {}
  const text = q.keyword?.trim().toLowerCase()
  if (text) {
    where.OR = [
      { id: { contains: text } },
      { title: { contains: text } },
      { planId: { contains: text } },
    ]
  }
  if (q.assignee) where.assignee = q.assignee
  if (q.status) where.status = q.status
  if (q.priority) where.priority = q.priority
  return where
}

/** 按条件查询任务，keyword 模糊匹配编号/标题/关联计划 */
export async function getTasks(q: TaskQuery = {}): Promise<DispatchTask[]> {
  const rows = await prisma.dispatchTask.findMany({ where: buildTaskWhere(q), orderBy: { createdAt: 'desc' } })
  return rows.map(toTask)
}

/** 列表分页：筛选下推 where，skip/take 只取当前页，count 单独统计筛选后总数。 */
export async function getTasksPage(q: TaskQuery & PageParams): Promise<PageResult<DispatchTask>> {
  const where = buildTaskWhere(q)
  const [rows, total] = await Promise.all([
    prisma.dispatchTask.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (q.page - 1) * q.pageSize,
      take: q.pageSize,
    }),
    prisma.dispatchTask.count({ where }),
  ])
  return { list: rows.map(toTask), total }
}

/** 状态流转白名单，与前端 nextStatuses 完全一致 */
const nextStatuses: Record<DispatchStatus, DispatchStatus[]> = {
  待接单: ['执行中', '已取消'],
  执行中: ['已完成', '已取消'],
  已完成: [],
  已取消: ['待接单'],
}

const pad = (value: number, width = 2) => String(value).padStart(width, '0')
const dayLabel = () => {
  const d = new Date()
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

/**
 * 新建派发任务。
 * 校验规则与前端 createTask 一致，业务错误抛 BizError（HTTP 200 + code≠0）。
 */
export async function createTask(payload: TaskDispatchPayload): Promise<DispatchTask> {
  const plan = await prisma.productionPlan.findUnique({ where: { id: payload.planId } })
  if (!plan) throw new BizError('关联计划不存在')
  if (plan.status === '已完成') throw new BizError('已完工计划不能再派发任务')

  // 同一计划已有未取消任务则不可重复派发
  const occupied = await prisma.dispatchTask.findFirst({
    where: { planId: plan.id, status: { not: '已取消' } },
    select: { id: true },
  })
  if (occupied) throw new BizError('该计划已有未取消的派发任务')

  const assignee = payload.assignee.trim()

  // 任务编号 DT-YYMMDD-NNN，序号取当天已有任务数 +1
  const today = dayLabel().replace(/-/g, '').slice(2)
  const todayCount = await prisma.dispatchTask.count({
    where: { id: { startsWith: `DT-${today}-` } },
  })
  const task = await prisma.dispatchTask.create({
    data: {
      id: `DT-${today}-${pad(todayCount + 1, 3)}`,
      planId: plan.id,
      title: payload.title?.trim() || `执行：${plan.title}`,
      line: plan.line,
      assignee,
      priority: payload.priority,
      deadline: payload.deadline,
      status: '待接单',
      progress: 0,
      remark: payload.remark.trim(),
      createdAt: dayLabel(),
    },
  })
  return toTask(task)
}

/** 编辑未结束的任务：关联计划与标题创建后不可改，仅更新负责人/优先级/截止/备注 */
export async function updateTask(payload: TaskUpdatePayload): Promise<DispatchTask[]> {
  const task = await prisma.dispatchTask.findUnique({ where: { id: payload.id } })
  if (!task) throw new BizError('任务不存在')
  if (task.status === '已完成' || task.status === '已取消') throw new BizError('已结束的任务不能编辑')

  await prisma.dispatchTask.update({
    where: { id: payload.id },
    data: {
      assignee: payload.assignee.trim(),
      priority: payload.priority,
      deadline: payload.deadline,
      remark: payload.remark.trim(),
    },
  })
  return getTasks()
}

/**
 * 任务状态流转：受白名单约束，防止跳过中间状态。
 * 置为已完成进度拉满 100，退回待接单进度归零（与前端一致）。
 */
export async function updateTaskStatus(payload: TaskStatusPayload): Promise<DispatchTask[]> {
  const task = await prisma.dispatchTask.findUnique({ where: { id: payload.id } })
  if (!task) throw new BizError('任务不存在')

  const current = task.status as DispatchStatus
  if (!nextStatuses[current].includes(payload.status)) {
    throw new BizError(`不能从「${current}」变为「${payload.status}」`)
  }

  const progress = payload.status === '已完成' ? 100 : payload.status === '待接单' ? 0 : task.progress
  await prisma.dispatchTask.update({
    where: { id: payload.id },
    data: { status: payload.status, progress },
  })
  return getTasks()
}
