/**
 * 大屏数据 seed：复刻前端 fetchDashboard 的初始值与推进逻辑，
 * 保证前端从 mock 切到真实接口后波动效果一致。
 */
import type { DashboardData } from '../types/business.types'

const pad = (v: number) => String(v).padStart(2, '0')
const clockLabelSec = (ts: number) => {
  const d = new Date(ts)
  return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
}
const jitter = (v: number, amount: number, decimals = 0) =>
  Number((v + (Math.random() - 0.45) * amount).toFixed(decimals))

function create(): DashboardData {
  const hours = Array.from({ length: 24 }, (_, i) => `${pad(i)}:00`)
  const trendPlan = hours.map((_, i) => 320 + Math.round(Math.sin((i / 24) * Math.PI * 2) * 55))
  const t = (sec: number) => clockLabelSec(Date.now() - sec * 1000)
  return {
    metrics: [
      { label: '今日产量', value: 12846, unit: '件', change: '+8.2%', direction: 'up' },
      { label: '一次良品率', value: 98.6, unit: '%', change: '+0.4%', direction: 'up' },
      { label: '设备在线率', value: 96.2, unit: '%', change: '+1.1%', direction: 'up' },
      { label: '综合能耗', value: 2748, unit: 'kWh', change: '-2.7%', direction: 'down' },
    ],
    trendHours: hours,
    trendActual: trendPlan.map((value, i) => value + Math.round(Math.sin(i * 1.7) * 24 + Math.cos(i * 0.6) * 12)),
    trendPlan,
    workshops: ['冲压车间', '焊装车间', '涂装车间', '总装车间', '机加车间', '包装车间'],
    workshopValues: [1240, 986, 812, 1486, 1064, 738],
    energy: [
      { name: '电力', value: 1420 }, { name: '天然气', value: 628 },
      { name: '压缩空气', value: 418 }, { name: '蒸汽', value: 282 },
    ],
    radar: [
      { name: '稼动率', value: 92, max: 100 }, { name: '完好率', value: 88, max: 100 },
      { name: '能效', value: 78, max: 100 }, { name: '节拍达成', value: 85, max: 100 },
      { name: '维护响应', value: 94, max: 100 }, { name: '质量稳定性', value: 90, max: 100 },
    ],
    rank: [
      { name: '总装一线', value: 98 }, { name: '焊装 A 线', value: 94 },
      { name: '冲压二线', value: 89 }, { name: '涂装一线', value: 83 }, { name: '机加三线', value: 76 },
    ],
    alerts: [
      { time: t(42), text: '涂装车间 3 号烘干炉温度波动异常', level: 'danger' },
      { time: t(186), text: '总装一线 AGV-07 电量低于 20%', level: 'warn' },
      { time: t(420), text: '焊装车间机器人 R12 完成预防性维护', level: 'info' },
      { time: t(705), text: '空压站压力恢复至标准区间', level: 'info' },
      { time: t(980), text: '冲压车间原料批次校验通过', level: 'info' },
    ],
    ticker: [
      '生产计划完成率 <b>96.8%</b>', '当前在线设备 <b>284 / 295</b> 台',
      '今日累计产量 <b>12,846</b> 件', '质量异常待处理 <b>3</b> 项',
      '能耗较昨日下降 <b>2.7%</b>', '订单交付准时率 <b>99.1%</b>',
    ],
    stageStats: [
      { label: '接入设备总数', value: '295' }, { label: '实时数据流', value: '1,842 /s' },
      { label: '数字孪生节点', value: '28' }, { label: '系统运行时长', value: '128 天' },
    ],
  }
}

function advance(d: DashboardData): void {
  d.metrics[0].value += Math.floor(Math.random() * 9) + 2
  d.metrics[1].value = Math.min(99.9, jitter(d.metrics[1].value, 0.25, 1))
  d.metrics[2].value = Number(Math.min(99.5, Math.max(93, jitter(d.metrics[2].value, 0.6, 1))).toFixed(1))
  d.metrics[3].value = Math.max(2400, jitter(d.metrics[3].value, 14))
  const hour = new Date().getHours()
  d.trendActual[hour] = Math.max(240, jitter(d.trendActual[hour], 26))
  d.workshopValues = d.workshopValues.map((v) => Math.max(400, jitter(v, 26)))
  d.energy = d.energy.map((item) => ({ ...item, value: Math.max(120, jitter(item.value, 12)) }))
  d.radar = d.radar.map((item) => ({ ...item, value: Math.min(99, Math.max(65, jitter(item.value, 2))) }))
  d.rank = [...d.rank]
    .map((item) => ({ ...item, value: Math.min(100, Math.max(60, jitter(item.value, 2))) }))
    .sort((a, b) => b.value - a.value)
}

let state: DashboardData | null = null

export function getDashboard(): DashboardData {
  if (!state) state = create()
  else advance(state)
  return structuredClone(state)
}
