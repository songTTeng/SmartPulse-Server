/**
 * 初始化 SQLite 默认数据：配置类数据用 upsert，业务数据逐条查缺补漏，
 * 重复执行不会覆盖用户在页面上的修改。
 * 运行：npm run prisma:seed
 */
import { PrismaClient, type Prisma } from '@prisma/client'
import { baseMenuRows } from '../src/data/menu.defaults'
import { defaultRoleRows, defaultUserRows } from '../src/data/system.defaults'
import type {
  OrderStatus, OrderPriority, PlanStatus, DispatchStatus,
} from '../src/types/business.types'

const prisma = new PrismaClient()

// 菜单/角色/用户与 reset 接口共用同一份默认数据，避免两边定义漂移。

const products = ['智能控制盒 A2', '工业网关 G7', '传感器模组 S3', '驱动板 V5', '显示终端 D1', '电源模块 P8']
const owners = ['张伟', '李娜', '王强', '陈静', '刘洋', '赵敏', '孙磊', '周倩']
const lines = ['一号产线', '二号产线', '三号产线', '四号产线', '五号产线', '六号产线']
const planLines = ['总装一线', '总装二线', '焊装线', '涂装线', '冲压线', '包装线']

const pad = (v: number) => String(v).padStart(2, '0')
const pad3 = (n: number) => String(n).padStart(3, '0')
const pad4 = (n: number) => String(n).padStart(4, '0')

// 固定种子保证每次生成的初始数据一致，方便对照前端 mock
let seed = 20261209
function rnd(): number {
  seed = (seed * 1103515245 + 12345) & 0x7fffffff
  return seed / 0x7fffffff
}
function pick<T>(arr: T[]): T { return arr[Math.floor(rnd() * arr.length)] }

/** 相对今天的日期标签，offset 为天数偏移 */
const dayLabel = (offset = 0) => {
  const d = new Date(Date.now() + offset * 86400000)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

function buildOrders(): Prisma.WorkOrderCreateInput[] {
  const list: Prisma.WorkOrderCreateInput[] = []
  for (let i = 1; i <= 66; i++) {
    const status = pick<OrderStatus>([
      '生产中', '生产中', '生产中', '待排产', '待排产', '已完工', '已完工', '已暂停', '已取消',
    ])
    const qty = 800 + Math.floor(rnd() * 9200)
    const ratio = status === '已完工' ? 1
      : status === '生产中' ? 0.15 + rnd() * 0.7
        : status === '待排产' ? 0 : rnd() * 0.3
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

/** 24 条计划：待排产不生成任务，其余按计划状态推导任务状态与进度 */
function buildPlans(): Prisma.ProductionPlanCreateInput[] {
  const list: Prisma.ProductionPlanCreateInput[] = []
  for (let i = 1; i <= 24; i++) {
    const status = pick<PlanStatus>([
      '待排产', '待排产', '已排产', '已排产', '生产中', '生产中', '生产中', '已完成',
    ])
    const qty = 1200 + Math.floor(rnd() * 8800)
    const ratio = status === '已完成' ? 1 : status === '生产中' ? 0.2 + rnd() * 0.6 : 0
    list.push({
      id: `PP-2026-${pad3(i)}`,
      title: `${pick(products)} · ${['量产', '试产', '补产'][Math.floor(rnd() * 3)]}计划`,
      product: pick(products),
      line: pick(planLines),
      qty,
      done: Math.floor(qty * ratio),
      status,
      priority: pick<OrderPriority>(['紧急', '高', '中', '中', '低']),
      owner: pick(owners),
      planStart: dayLabel((i % 7) - 3),
      planEnd: dayLabel((i % 7) + 2),
    })
  }
  return list
}

function buildTasks(plans: Prisma.ProductionPlanCreateInput[]): Prisma.DispatchTaskCreateInput[] {
  const list: Prisma.DispatchTaskCreateInput[] = []
  plans.forEach((plan) => {
    if (plan.status === '待排产') return
    const status: DispatchStatus = plan.status === '已完成'
      ? '已完成'
      : plan.status === '生产中'
        ? pick<DispatchStatus>(['执行中', '执行中', '待接单'])
        : pick<DispatchStatus>(['待接单', '执行中'])
    list.push({
      id: `DT-2026-${pad3(list.length + 1)}`,
      planId: plan.id,
      title: `执行：${plan.title}`,
      line: plan.line,
      assignee: plan.owner,
      priority: plan.priority,
      deadline: plan.planEnd,
      status,
      progress: status === '已完成' ? 100
        : status === '执行中' ? Math.max(10, Math.round((plan.done / plan.qty) * 100)) : 0,
      remark: '',
      createdAt: plan.planStart,
    })
  })
  return list
}

async function main() {
  console.log('[seed] 开始初始化默认数据...')

  for (const menu of baseMenuRows) {
    await prisma.menu.upsert({ where: { key: menu.key }, create: menu, update: {} })
  }
  // menuKeys 在 defaults 中已是 JSON 字符串
  for (const role of defaultRoleRows) {
    await prisma.role.upsert({ where: { id: role.id }, create: role, update: {} })
  }
  for (const user of defaultUserRows) {
    await prisma.user.upsert({ where: { id: user.id }, create: user, update: {} })
  }
  await prisma.appState.upsert({
    where: { key: 'currentUserId' },
    create: { key: 'currentUserId', value: 'u1' },
    update: {},
  })

  // 业务数据只补缺失行，已存在的记录保留页面上的修改结果
  const orders = buildOrders()
  let orderCreated = 0
  for (const order of orders) {
    const existing = await prisma.workOrder.findUnique({ where: { id: order.id }, select: { id: true } })
    if (!existing) {
      await prisma.workOrder.create({ data: order })
      orderCreated++
    }
  }

  const plans = buildPlans()
  let planCreated = 0
  for (const plan of plans) {
    const existing = await prisma.productionPlan.findUnique({ where: { id: plan.id }, select: { id: true } })
    if (!existing) {
      await prisma.productionPlan.create({ data: plan })
      planCreated++
    }
  }

  let taskCreated = 0
  for (const task of buildTasks(plans)) {
    const existing = await prisma.dispatchTask.findUnique({ where: { id: task.id }, select: { id: true } })
    if (!existing) {
      await prisma.dispatchTask.create({ data: task })
      taskCreated++
    }
  }

  console.log(`[seed] 菜单 ${await prisma.menu.count()} 条、角色 ${await prisma.role.count()} 条、用户 ${await prisma.user.count()} 条`)
  console.log(`[seed] 新增工单 ${orderCreated} 条、计划 ${planCreated} 条、任务 ${taskCreated} 条`)
  console.log('[seed] 全部完成 ✓')
}

main()
  .catch((err) => {
    console.error('[seed] 失败:', err)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
