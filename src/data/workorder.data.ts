/** 工单 seed 与筛选，复刻前端 buildOrders / filterOrders。 */
import type { WorkOrder, WorkOrderQuery, OrderStatus, OrderPriority } from '../types/business.types'

const products = ['智能控制盒 A2', '工业网关 G7', '传感器模组 S3', '驱动板 V5', '显示终端 D1', '电源模块 P8']
const owners = ['张伟', '李娜', '王强', '陈静', '刘洋', '赵敏', '孙磊', '周倩']
const lines = ['一号产线', '二号产线', '三号产线', '四号产线', '五号产线', '六号产线']

let seed = 20261209
function rnd(): number {
  seed = (seed * 1103515245 + 12345) & 0x7fffffff
  return seed / 0x7fffffff
}
function pick<T>(arr: T[]): T { return arr[Math.floor(rnd() * arr.length)] }
const pad = (v: number) => String(v).padStart(2, '0')
const pad4 = (n: number) => String(n).padStart(4, '0')

function buildOrders(): WorkOrder[] {
  const list: WorkOrder[] = []
  for (let i = 1; i <= 66; i++) {
    const status = pick<OrderStatus>([
      '生产中', '生产中', '生产中', '待排产', '待排产', '已完工', '已完工', '已暂停', '已取消',
    ])
    const qty = 800 + Math.floor(rnd() * 9200)
    const ratio = status === '已完工' ? 1 : status === '生产中' ? 0.15 + rnd() * 0.7 : status === '待排产' ? 0 : rnd() * 0.3
    list.push({
      id: `WO-2026-${pad4(i)}`,
      name: `${pick(products)} · ${status === '已完工' ? '量产' : '批次'}订单`,
      product: pick(products),
      line: pick(lines),
      qty,
      done: Math.floor(qty * ratio),
      status,
      priority: pick<OrderPriority>(['紧急', '高', '中', '中', '低']),
      owner: pick(owners),
      planEnd: `2026-12-${pad(1 + Math.floor(rnd() * 29))}`,
    })
  }
  return list
}

let orders: WorkOrder[] | null = null
function all(): WorkOrder[] {
  if (!orders) orders = buildOrders()
  return orders
}

export function getWorkOrders(q: WorkOrderQuery = {}): WorkOrder[] {
  const from = q.startDate || ''
  const to = q.endDate || ''
  return structuredClone(all().filter((o) => {
    if (q.no && !o.id.toLowerCase().includes(q.no.toLowerCase())) return false
    if (q.name && !o.name.toLowerCase().includes(q.name.toLowerCase())) return false
    if (q.line && o.line !== q.line) return false
    if (q.status && o.status !== q.status) return false
    if (q.priority && o.priority !== q.priority) return false
    if (from && o.planEnd < from) return false
    if (to && o.planEnd > to) return false
    return true
  }))
}
