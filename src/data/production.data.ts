/** 产线总览 seed，复刻前端 createProduction / advanceProduction。 */
import type { ProductionOverview, EventLevel } from '../types/business.types'

const pad = (v: number) => String(v).padStart(2, '0')
const clockLabel = () => new Date().toTimeString().slice(0, 8)

let eventId = 0
const eventTemplates: Array<{ text: string; level: EventLevel }> = [
  { text: '工单投产，节拍稳定', level: 'done' },
  { text: '完成批次质检，全部合格', level: 'done' },
  { text: '设备参数自动校准完成', level: 'info' },
  { text: '物料补给到位，继续生产', level: 'info' },
  { text: '检测到节拍波动，已自动补偿', level: 'warn' },
  { text: '工位传感器信号异常，请检查', level: 'warn' },
  { text: '换型指令下发，产线切换中', level: 'info' },
]

function create(): ProductionOverview {
  const labels: string[] = []
  const actual: number[] = []
  const target: number[] = []
  for (let i = 11; i >= 0; i--) {
    const d = new Date(Date.now() - i * 3600 * 1000)
    labels.push(`${pad(d.getHours())}:00`)
    actual.push(1500 + Math.round(Math.random() * 600))
    target.push(1800 + Math.round(Math.random() * 120))
  }
  return {
    kpiValues: [12846, 98.6, 92.4, 36],
    sparks: [
      [12, 16, 14, 20, 18, 24, 22, 28], [18, 17, 20, 19, 22, 21, 24, 25],
      [14, 18, 16, 19, 17, 21, 20, 23], [22, 20, 24, 21, 19, 17, 18, 15],
    ],
    lines: [
      { name: '总装一线', order: 'WO-2408-013', state: 'run', takt: 42, output: 2180, progress: 86, oee: 94.2 },
      { name: '总装二线', order: 'WO-2408-014', state: 'run', takt: 45, output: 1960, progress: 74, oee: 91.8 },
      { name: '焊装线', order: 'WO-2408-009', state: 'alarm', takt: 38, output: 1520, progress: 62, oee: 83.5 },
      { name: '涂装线', order: 'WO-2408-011', state: 'run', takt: 55, output: 1740, progress: 78, oee: 89.6 },
      { name: '冲压线', order: 'WO-2408-007', state: 'idle', takt: 30, output: 980, progress: 45, oee: 76.2 },
      { name: '包装线', order: 'WO-2408-016', state: 'run', takt: 36, output: 2320, progress: 92, oee: 95.1 },
    ],
    events: [
      { id: ++eventId, time: clockLabel(), line: '焊装线', text: '工位传感器信号异常，请检查', level: 'warn' },
      { id: ++eventId, time: clockLabel(), line: '总装一线', text: '完成批次质检，全部合格', level: 'done' },
      { id: ++eventId, time: clockLabel(), line: '涂装线', text: '物料补给到位，继续生产', level: 'info' },
      { id: ++eventId, time: clockLabel(), line: '包装线', text: '工单投产，节拍稳定', level: 'done' },
      { id: ++eventId, time: clockLabel(), line: '冲压线', text: '产线进入待机，等待排程', level: 'info' },
    ],
    throughput: actual[actual.length - 1],
    trendLabels: labels,
    trendActual: actual,
    trendTarget: target,
    funnelStages: [
      { name: '上料', value: 12846 }, { name: '冲压', value: 12580 },
      { name: '焊装', value: 12240 }, { name: '涂装', value: 12010 },
      { name: '总装', value: 11860 }, { name: '成品', value: 11680 },
    ],
  }
}

function makeEvent(p: ProductionOverview) {
  const t = eventTemplates[Math.floor(Math.random() * eventTemplates.length)]
  const line = p.lines[Math.floor(Math.random() * p.lines.length)]
  return { id: ++eventId, time: clockLabel(), line: line.name, text: t.text, level: t.level }
}

function advance(p: ProductionOverview): void {
  const targets = [12846, 98.6, 92.4, 36]
  const ratios = [0.012, 0.004, 0.004, 0.06]
  p.kpiValues = p.kpiValues.map((v, i) => Math.max(0, v + (Math.random() - 0.5) * targets[i] * ratios[i]))
  p.sparks = p.sparks.map((s) => [...s.slice(1), Math.max(8, Math.min(28, s[s.length - 1] + (Math.random() - 0.5) * 8))])
  p.lines.forEach((line) => {
    if (Math.random() < 0.08) {
      const states = ['run', 'run', 'run', 'idle', 'alarm'] as const
      line.state = states[Math.floor(Math.random() * states.length)]
    }
    line.takt = Math.max(28, Math.min(60, line.takt + Math.round((Math.random() - 0.5) * 4)))
    line.output += Math.floor(Math.random() * 12)
    line.progress = Math.min(99, line.progress + Math.random() * 1.5)
    line.oee = Math.min(99.5, Math.max(70, line.oee + (Math.random() - 0.5) * 1.8))
  })
  const next = 1450 + Math.round(Math.random() * 650)
  const d = new Date()
  p.trendLabels = [...p.trendLabels.slice(1), `${pad(d.getHours())}:${pad(d.getMinutes())}`]
  p.trendActual = [...p.trendActual.slice(1), next]
  p.trendTarget = [...p.trendTarget.slice(1), 1800 + Math.round(Math.random() * 120)]
  p.throughput = next
  p.events = [makeEvent(p), ...p.events].slice(0, 8)
}

let state: ProductionOverview | null = null

export function getProduction(): ProductionOverview {
  if (!state) state = create()
  else advance(state)
  return structuredClone(state)
}
