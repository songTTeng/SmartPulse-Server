/** 首页实时区 seed，复刻前端 createHome / advanceHome。 */
import type { HomeRealtime } from '../types/business.types'

const pad = (v: number) => String(v).padStart(2, '0')
const clockLabel = () => new Date().toTimeString().slice(0, 8)
const clockLabelSec = (ts: number) => {
  const d = new Date(ts)
  return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
}

function create(): HomeRealtime {
  const labels: string[] = []
  const flows: number[] = []
  for (let i = 11; i >= 0; i--) {
    labels.push(clockLabelSec(Date.now() - i * 2 * 1000))
    flows.push(1500 + Math.round(Math.random() * 600))
  }
  return {
    kpiValues: [12846, 98.6, 96.2, 2748],
    sparks: [
      [12, 16, 14, 20, 18, 24, 22, 28], [18, 17, 20, 19, 22, 21, 24, 25],
      [14, 18, 16, 19, 17, 21, 20, 23], [22, 20, 24, 21, 19, 17, 18, 15],
    ],
    bars: [
      { label: '一车间', value: 76, c1: '#2ce3ff', c2: '#1466c8' },
      { label: '二车间', value: 92, c1: '#36e0a8', c2: '#12856b' },
      { label: '三车间', value: 64, c1: '#3d7dff', c2: '#2240b0' },
      { label: '四车间', value: 84, c1: '#2ce3ff', c2: '#1466c8' },
      { label: '五车间', value: 70, c1: '#ffb547', c2: '#b56a12' },
      { label: '六车间', value: 88, c1: '#36e0a8', c2: '#12856b' },
    ],
    rings: [
      { label: '设备健康度', value: 96.2, color: '#2ce3ff' },
      { label: '能源效率', value: 88.5, color: '#36e0a8' },
      { label: '计划达成率', value: 92.4, color: '#ffb547' },
    ],
    throughput: flows[flows.length - 1],
    timeLabels: labels,
    flowData: flows,
  }
}

function advance(h: HomeRealtime): void {
  const bases = [12846, 98.6, 96.2, 2748]
  h.kpiValues = h.kpiValues.map((v, i) => {
    const ratio = bases[i] === 12846 || bases[i] === 2748 ? 0.012 : 0.004
    return Math.max(0, v + (Math.random() - 0.5) * bases[i] * ratio)
  })
  h.bars.forEach((bar) => { bar.value = Math.min(100, Math.max(35, bar.value + (Math.random() - 0.5) * 16)) })
  h.rings.forEach((ring) => { ring.value = Math.min(99.9, Math.max(70, ring.value + (Math.random() - 0.5) * 2.4)) })
  const next = 1500 + Math.round(Math.random() * 600)
  h.timeLabels = [...h.timeLabels.slice(1), clockLabel()]
  h.flowData = [...h.flowData.slice(1), next]
  h.throughput = next
  h.sparks = h.sparks.map((s) => [...s.slice(1), Math.max(8, Math.min(28, s[s.length - 1] + (Math.random() - 0.5) * 8))])
}

let state: HomeRealtime | null = null

export function getHomeRealtime(): HomeRealtime {
  if (!state) state = create()
  else advance(state)
  return structuredClone(state)
}
