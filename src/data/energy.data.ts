/**
 * 能耗仓库：读数表是唯一数据源，总览取最近 14 天，分析按筛选条件聚合。
 * 折算系数固定为 0.57 kg CO₂/kWh，前端只展示计算结果。
 */
import { Prisma, type EnergyReading as ReadingRow } from '@prisma/client'
import { prisma } from '../database/prisma.client'
import type {
  EnergyReading, EnergyQuery, EnergyOverview, EnergyAnalysis, EnergyFlow, EnergyType, EnergyDeviation,
} from '../types/business.types'

const CARBON_FACTOR = 0.57
const pad = (v: number) => String(v).padStart(2, '0')

function toReading(row: ReadingRow): EnergyReading {
  return {
    id: row.id,
    date: row.date,
    workshop: row.workshop,
    type: row.type as EnergyType,
    value: row.value,
    baseline: row.baseline,
  }
}

function dayLabel(offset = 0): string {
  const d = new Date(Date.now() + offset * 86400000)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

/** 按 name 同时累计实际与基准，用于车间 / 能源类型分组 */
function groupByName(list: EnergyReading[], key: (item: EnergyReading) => string) {
  const map = new Map<string, { actual: number; baseline: number }>()
  list.forEach((item) => {
    const current = map.get(key(item)) ?? { actual: 0, baseline: 0 }
    current.actual += item.value
    current.baseline += item.baseline
    map.set(key(item), current)
  })
  return [...map].map(([name, sum]) => ({
    name,
    value: Math.round(sum.actual),
    baseline: Math.round(sum.baseline),
  }))
}

export async function getEnergyReadings(q: EnergyQuery = {}): Promise<EnergyReading[]> {
  const where: Prisma.EnergyReadingWhereInput = {}
  if (q.startDate || q.endDate) {
    where.date = {
      ...(q.startDate ? { gte: q.startDate } : {}),
      ...(q.endDate ? { lte: q.endDate } : {}),
    }
  }
  if (q.workshop) where.workshop = q.workshop
  if (q.type) where.type = q.type
  const rows = await prisma.energyReading.findMany({ where, orderBy: [{ date: 'asc' }, { workshop: 'asc' }] })
  return rows.map(toReading)
}

/** 流向矩阵直接来自读数表，避免用总量占比估算来源到车间的分配 */
function buildFlow(list: EnergyReading[]): EnergyFlow {
  const links = new Map<string, { source: string; target: string; value: number }>()
  const sources = new Map<string, number>()
  const workshops = new Map<string, number>()
  list.forEach((item) => {
    const key = `${item.type}|${item.workshop}`
    const link = links.get(key) ?? { source: item.type, target: item.workshop, value: 0 }
    link.value += item.value
    links.set(key, link)
    sources.set(item.type, (sources.get(item.type) ?? 0) + item.value)
    workshops.set(item.workshop, (workshops.get(item.workshop) ?? 0) + item.value)
  })
  return {
    sources: [...sources].map(([name, value]) => ({ name, value: Math.round(value) })),
    workshops: [...workshops].map(([name, value]) => ({ name, value: Math.round(value) })),
    links: [...links.values()].map((item) => ({ ...item, value: Math.round(item.value) })),
    total: Math.round(list.reduce((sum, item) => sum + item.value, 0)),
  }
}

export async function getEnergyOverview(): Promise<EnergyOverview> {
  const latest = await prisma.energyReading.findFirst({ orderBy: { date: 'desc' }, select: { date: true } })
  const end = latest?.date ?? dayLabel()
  const startDate = dayLabel(-13)
  const [all, recent] = await Promise.all([
    prisma.energyReading.findMany({ where: { date: { gte: startDate, lte: end } } }),
    prisma.energyReading.findMany({ where: { date: end } }),
  ])
  const list = all.map(toReading)
  const today = recent.map(toReading)
  const dates = [...new Set(list.map((item) => item.date))].sort()
  const daily = dates.map((date) => {
    const rows = list.filter((item) => item.date === date)
    return {
      date,
      value: Math.round(rows.reduce((sum, item) => sum + item.value, 0)),
      baseline: Math.round(rows.reduce((sum, item) => sum + item.baseline, 0)),
    }
  })

  const todayValue = today.reduce((sum, item) => sum + item.value, 0)
  const todayBaseline = today.reduce((sum, item) => sum + item.baseline, 0)
  const total = daily.reduce((sum, item) => sum + item.value, 0)
  const baseline = daily.reduce((sum, item) => sum + item.baseline, 0)
  const change = todayBaseline ? ((todayValue - todayBaseline) / todayBaseline) * 100 : 0
  const efficiency = baseline ? Number(((baseline - total) / baseline * 100).toFixed(1)) : 0

  const alerts: EnergyOverview['alerts'] = []
  list.filter((item) => item.value > item.baseline * 1.12).slice(0, 3).forEach((item) => {
    alerts.push({
      date: item.date,
      text: `${item.workshop} ${item.type}能耗超出基准 ${Math.round((item.value / item.baseline - 1) * 100)}%`,
      level: 'warn',
    })
  })
  if (!alerts.length) alerts.push({ date: end, text: '各车间能耗均在基准范围内', level: 'info' })

  return {
    kpis: [
      { label: '今日能耗', value: Math.round(todayValue), unit: 'kWh', change: `${change >= 0 ? '+' : ''}${change.toFixed(1)}%`, direction: change > 0 ? 'up' : 'down' },
      { label: '近14日累计', value: total, unit: 'kWh', change: `基准 ${baseline.toLocaleString()}`, direction: total > baseline ? 'up' : 'down' },
      { label: '节能率', value: efficiency, unit: '%', change: efficiency >= 0 ? '优于基准' : '高于基准', direction: efficiency >= 0 ? 'down' : 'up' },
      { label: '碳排放折算', value: Math.round(todayValue * CARBON_FACTOR), unit: 'kg', change: '按 0.57 kg/kWh', direction: 'down' },
    ],
    trendLabels: dates.map((date) => date.slice(5)),
    trendActual: daily.map((item) => item.value),
    trendBaseline: daily.map((item) => item.baseline),
    types: groupByName(list, (item) => item.type).map(({ name, value }) => ({ name, value })),
    workshops: groupByName(list, (item) => item.workshop),
    efficiency,
    carbon: Math.round(todayValue * CARBON_FACTOR),
    alerts,
    flow: buildFlow(list),
  }
}

/** 日期 × 车间交叉矩阵：把四种能源读数合并到同一格，再算相对基准的偏离率 */
function buildDeviation(list: EnergyReading[]): EnergyDeviation[] {
  const workshops = [...new Set(list.map((item) => item.workshop))]
  const dates = [...new Set(list.map((item) => item.date))].sort()
  const cells = new Map<string, { actual: number; baseline: number }>()
  list.forEach((item) => {
    const key = `${item.date}|${item.workshop}`
    const cell = cells.get(key) ?? { actual: 0, baseline: 0 }
    cell.actual += item.value
    cell.baseline += item.baseline
    cells.set(key, cell)
  })
  return dates.flatMap((date) => workshops.map((workshop) => {
    const cell = cells.get(`${date}|${workshop}`) ?? { actual: 0, baseline: 0 }
    return {
      date,
      workshop,
      actual: Math.round(cell.actual),
      baseline: Math.round(cell.baseline),
      rate: cell.baseline ? Number(((cell.actual / cell.baseline - 1) * 100).toFixed(1)) : 0,
    }
  }))
}

export async function getEnergyAnalysis(q: EnergyQuery = {}): Promise<EnergyAnalysis> {
  const list = await getEnergyReadings(q)
  const dates = [...new Set(list.map((item) => item.date))].sort()
  const daily = dates.map((date) => {
    const rows = list.filter((item) => item.date === date)
    return {
      date,
      value: Math.round(rows.reduce((sum, item) => sum + item.value, 0)),
      baseline: Math.round(rows.reduce((sum, item) => sum + item.baseline, 0)),
    }
  })
  const total = daily.reduce((sum, item) => sum + item.value, 0)
  const baseline = daily.reduce((sum, item) => sum + item.baseline, 0)
  const peak = daily.reduce(
    (best, item) => (item.value > best.value ? item : best),
    { date: '', value: 0, baseline: 0 },
  )
  const workshops = groupByName(list, (item) => item.workshop)
  const anomalies = list
    .filter((item) => item.baseline && item.value > item.baseline * 1.15)
    .sort((a, b) => (b.value / b.baseline) - (a.value / a.baseline))
    .slice(0, 8)
    .map((item) => ({
      date: item.date,
      workshop: item.workshop,
      text: `${item.type}能耗 ${Math.round(item.value)} kWh，高于基准 ${Math.round(item.baseline)} kWh`,
      deviation: Number(((item.value / item.baseline - 1) * 100).toFixed(1)),
    }))

  return {
    labels: dates.map((date) => date.slice(5)),
    actual: daily.map((item) => item.value),
    baseline: daily.map((item) => item.baseline),
    total,
    saved: baseline - total,
    peak: { label: peak.date, value: peak.value },
    workshopCompare: workshops.map((item) => ({
      name: item.name,
      actual: item.value,
      baseline: item.baseline,
      rate: item.baseline ? Number(((item.value - item.baseline) / item.baseline * 100).toFixed(1)) : 0,
    })),
    typeShare: groupByName(list, (item) => item.type).map(({ name, value }) => ({ name, value })),
    anomalies,
    deviation: buildDeviation(list),
  }
}

export async function getEnergyFlow(q: EnergyQuery = {}): Promise<EnergyFlow> {
  return buildFlow(await getEnergyReadings(q))
}
