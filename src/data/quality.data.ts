/**
 * 质检记录仓库：记录增删改查与判定落库；质量追溯按批次聚合质检记录推导工序链。
 */
import { Prisma, type QualityCheck as QualityRow } from '@prisma/client'
import { BizError } from '../common/filters/all-exception.filter'
import { prisma } from '../database/prisma.client'
import type {
  QualityCheck, QualityQuery, QualityPayload, QualityUpdatePayload,
  QualityResultPayload, Traceability, QualityStage, QualityResult,
} from '../types/business.types'

const now = () => new Date().toLocaleString('zh-CN', { hour12: false }).replace(/\//g, '-')
const pad4 = (n: number) => String(n).padStart(4, '0')

function toCheck(row: QualityRow): QualityCheck {
  return {
    id: row.id, batch: row.batch, product: row.product, line: row.line,
    workOrder: row.workOrder, stage: row.stage as QualityStage,
    inspector: row.inspector, result: row.result as QualityResult,
    samples: row.samples, defects: row.defects, defectType: row.defectType,
    remark: row.remark, createdAt: row.createdAt,
  }
}

export async function getChecks(q: QualityQuery = {}): Promise<QualityCheck[]> {
  const where: Prisma.QualityCheckWhereInput = {}
  const text = q.keyword?.trim().toLowerCase()
  if (text) {
    where.OR = [
      { id: { contains: text } },
      { batch: { contains: text } },
      { product: { contains: text } },
      { workOrder: { contains: text } },
    ]
  }
  if (q.batch) where.batch = q.batch
  if (q.result) where.result = q.result
  if (q.stage) where.stage = q.stage
  if (q.line) where.line = q.line
  const rows = await prisma.qualityCheck.findMany({ where, orderBy: { createdAt: 'desc' } })
  return rows.map(toCheck)
}

/** 编号按已有数量递增，跳过历史编号 */
async function nextCheckId(): Promise<string> {
  let index = (await prisma.qualityCheck.count()) + 1
  while (await prisma.qualityCheck.findUnique({ where: { id: `QC-2026-${pad4(index)}` }, select: { id: true } })) {
    index++
  }
  return `QC-2026-${pad4(index)}`
}

export async function createCheck(payload: QualityPayload): Promise<QualityCheck> {
  if (!payload.batch.trim() || !payload.product.trim()) throw new BizError('批次号和产品名称不能为空')
  if (payload.defects > payload.samples) throw new BizError('不良数不能大于抽检数')
  const row = await prisma.qualityCheck.create({
    data: { ...payload, id: await nextCheckId(), createdAt: now() },
  })
  return toCheck(row)
}

export async function updateCheck(payload: QualityUpdatePayload): Promise<QualityCheck[]> {
  const current = await prisma.qualityCheck.findUnique({ where: { id: payload.id }, select: { id: true } })
  if (!current) throw new BizError('质检记录不存在')
  if (payload.defects > payload.samples) throw new BizError('不良数不能大于抽检数')
  const { id, ...data } = payload
  await prisma.qualityCheck.update({ where: { id }, data })
  return getChecks()
}

/** 判定流转：只有合格 / 返工 / 报废三种结果 */
export async function changeCheckResult(payload: QualityResultPayload): Promise<QualityCheck[]> {
  const current = await prisma.qualityCheck.findUnique({ where: { id: payload.id }, select: { id: true } })
  if (!current) throw new BizError('质检记录不存在')
  await prisma.qualityCheck.update({ where: { id: payload.id }, data: { result: payload.result } })
  return getChecks()
}

const STAGE_ORDER: QualityStage[] = ['来料', '首件', '巡检', '终检']

/** 按批次追溯：工序链按已检工序推进，质检记录直接取该批次全部记录 */
export async function traceBatch(batch: string): Promise<Traceability> {
  const checks = (await prisma.qualityCheck.findMany({
    where: { batch },
    orderBy: { createdAt: 'asc' },
  })).map(toCheck)
  if (!checks.length) throw new BizError(`批次 ${batch} 暂无质检记录`)

  const first = checks[0]
  const doneStages = new Set(checks.map((c) => c.stage))
  let passedCurrent = false
  const stages = STAGE_ORDER.map((stage) => {
    if (doneStages.has(stage)) {
      const check = checks.find((c) => c.stage === stage)!
      if (check.result !== '合格') passedCurrent = true
      return { name: stage, time: check.createdAt, operator: check.inspector, status: 'done' as const }
    }
    const status = passedCurrent ? 'pending' as const : 'current' as const
    return { name: stage, time: '', operator: '', status }
  })

  const passed = checks.filter((c) => c.result === '合格').length
  const rework = checks.filter((c) => c.result === '返工').length
  const scrap = checks.filter((c) => c.result === '报废').length
  return {
    batch,
    product: first.product,
    line: first.line,
    workOrder: first.workOrder,
    producedAt: first.createdAt,
    stages,
    checks,
    summary: {
      total: checks.length, passed, rework, scrap,
      passRate: checks.length ? Number((passed / checks.length * 100).toFixed(1)) : 0,
    },
  }
}
