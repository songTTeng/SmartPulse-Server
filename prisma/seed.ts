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
  DeviceState, MaintenanceStatus, MaintenancePriority, EnergyType,
} from '../src/types/business.types'

const prisma = new PrismaClient()

// 菜单/角色/用户与 reset 接口共用同一份默认数据，避免两边定义漂移。

const products = ['智能控制盒 A2', '工业网关 G7', '传感器模组 S3', '驱动板 V5', '显示终端 D1', '电源模块 P8']
const owners = ['宋腾', '李娜', '王强', '陈静', '刘洋', '赵敏', '孙磊', '周倩']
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

const workshops = ['冲压车间', '焊装车间', '涂装车间', '总装车间', '机加车间', '包装车间']
const deviceTypes = ['数控机床', '工业机器人', '传送带', 'AGV小车', '空压机', '检测设备', '装配工位', '仓储设备']
const vendors = ['西门子', '发那科', 'ABB', '库卡', '三菱', '国产集成']
const energyTypes: EnergyType[] = ['电力', '天然气', '压缩空气', '蒸汽']
const energyFactors: Record<EnergyType, number> = { 电力: 1, 天然气: 0.42, 压缩空气: 0.26, 蒸汽: 0.34 }

function buildDevices(): Prisma.DeviceCreateInput[] {
  const list: Prisma.DeviceCreateInput[] = []
  for (let i = 1; i <= 32; i++) {
    const type = deviceTypes[(i - 1) % deviceTypes.length]
    const status = pick<DeviceState>(['运行', '运行', '运行', '待机', '故障', '停用'])
    const health = status === '故障' ? 42 + Math.floor(rnd() * 18)
      : status === '停用' ? 65 + Math.floor(rnd() * 15)
        : 82 + Math.floor(rnd() * 18)
    list.push({
      id: `EQ-${pad4(i)}`,
      name: `${type} ${pad(i)} 号机`,
      code: `DEV-${type.slice(0, 2)}-${pad3(i)}`,
      type,
      workshop: workshops[(i - 1) % workshops.length],
      line: lines[(i - 1) % lines.length],
      model: `SP-${1000 + i}`,
      vendor: vendors[(i - 1) % vendors.length],
      installedAt: dayLabel(-300 - i * 17),
      status,
      owner: owners[(i - 1) % owners.length],
      runtimeHours: 1200 + Math.floor(rnd() * 8200),
      health,
      load: status === '运行' ? 52 + Math.floor(rnd() * 40) : status === '停用' ? 0 : Math.floor(rnd() * 18),
      temperature: status === '运行' ? 62 + Math.round(rnd() * 16) : 28 + Math.round(rnd() * 6),
      vibration: Number((status === '运行' ? 1.1 + rnd() * 1.4 : 0.3 + rnd() * 0.4).toFixed(2)),
      lastMaintenance: dayLabel(-Math.floor(rnd() * 90)),
    })
  }
  return list
}

function buildMaintenance(devices: Prisma.DeviceCreateInput[]): Prisma.MaintenanceOrderCreateInput[] {
  const list: Prisma.MaintenanceOrderCreateInput[] = []
  const types = ['预防性维保', '故障维修', '设备点检']
  const descriptions = ['更换易损件并校准精度', '巡检异常噪声，排查传动机构', '按计划完成精度校验', '清理冷却系统，补充润滑油脂']
  for (let i = 1; i <= 18; i++) {
    const device = devices[(i * 3) % devices.length]
    const status = pick<MaintenanceStatus>(['待处理', '待处理', '处理中', '处理中', '已完成', '已关闭'])
    const planDate = dayLabel(-8 + (i % 17))
    list.push({
      id: `MT-${new Date().getFullYear()}-${pad4(i)}`,
      title: `${device.name} · ${types[i % types.length]}`,
      deviceId: device.id,
      deviceName: device.name,
      type: types[i % types.length],
      assignee: owners[(i + 2) % owners.length],
      priority: pick<MaintenancePriority>(['紧急', '高', '中', '中', '低']),
      status,
      planDate,
      finishDate: status === '已完成' || status === '已关闭' ? dayLabel(-3 + (i % 8)) : '',
      description: descriptions[i % descriptions.length],
      createdAt: dayLabel(-12 + (i % 15)),
    })
  }
  return list
}

function buildEnergyReadings(): Prisma.EnergyReadingCreateInput[] {
  const list: Prisma.EnergyReadingCreateInput[] = []
  for (let day = 29; day >= 0; day--) {
    const date = dayLabel(-day)
    workshops.forEach((workshop, wi) => {
      energyTypes.forEach((type) => {
        const base = 860 + wi * 120 + Math.round(Math.sin((29 - day) / 4) * 80)
        const baseline = Number((base * energyFactors[type]).toFixed(1))
        const spike = rnd() > 0.94 ? 1.18 : 1
        const value = Number((baseline * (0.88 + rnd() * 0.2) * spike).toFixed(1))
        list.push({ date, workshop, type, value, baseline })
      })
    })
  }
  return list
}

// ============ 质检 / 配置类默认数据 ============

const defaultParams: Prisma.SysParamCreateInput[] = [
  { key: 'production.shiftHours', name: '单班工作时长', group: '生产', value: '8', valueType: 'number', description: '每班标准工时，单位小时' },
  { key: 'production.targetOee', name: '目标设备综合效率', group: '生产', value: '90', valueType: 'number', description: 'OEE 预警阈值，低于该值提示' },
  { key: 'production.autoDispatch', name: '自动派发任务', group: '生产', value: 'false', valueType: 'boolean', description: '计划确认后是否自动派发任务' },
  { key: 'quality.passRateLimit', name: '一次合格率下限', group: '质量', value: '95', valueType: 'number', description: '低于该合格率触发质量告警' },
  { key: 'quality.sampleRatio', name: '抽检比例', group: '质量', value: '10', valueType: 'number', description: '默认抽检百分比' },
  { key: 'quality.recheckEnabled', name: '终检复检', group: '质量', value: 'true', valueType: 'boolean', description: '终检不合格时是否强制复检' },
  { key: 'device.alarmTemp', name: '设备温度告警值', group: '设备', value: '85', valueType: 'number', description: '运行温度上限，单位 ℃' },
  { key: 'device.maintainCycle', name: '维保周期', group: '设备', value: '30', valueType: 'number', description: '预防性维保间隔天数' },
  { key: 'system.sessionTimeout', name: '登录超时时间', group: '系统', value: '120', valueType: 'number', description: '无操作自动退出，单位分钟' },
  { key: 'system.dateFormat', name: '日期格式', group: '系统', value: 'YYYY-MM-DD', valueType: 'string', description: '页面日期显示格式' },
]

const defaultDicts: Prisma.DictItemCreateInput[] = [
  { type: 'defect_type', label: '尺寸超差', value: 'size', sortOrder: 1, enabled: true, remark: '' },
  { type: 'defect_type', label: '表面划伤', value: 'scratch', sortOrder: 2, enabled: true, remark: '' },
  { type: 'defect_type', label: '焊接不良', value: 'weld', sortOrder: 3, enabled: true, remark: '' },
  { type: 'defect_type', label: '装配错位', value: 'assembly', sortOrder: 4, enabled: true, remark: '' },
  { type: 'device_type', label: '数控机床', value: 'cnc', sortOrder: 1, enabled: true, remark: '' },
  { type: 'device_type', label: '工业机器人', value: 'robot', sortOrder: 2, enabled: true, remark: '' },
  { type: 'device_type', label: '输送设备', value: 'conveyor', sortOrder: 3, enabled: true, remark: '' },
  { type: 'maintain_type', label: '预防性维保', value: 'preventive', sortOrder: 1, enabled: true, remark: '' },
  { type: 'maintain_type', label: '故障维修', value: 'repair', sortOrder: 2, enabled: true, remark: '' },
  { type: 'maintain_type', label: '设备点检', value: 'inspect', sortOrder: 3, enabled: true, remark: '' },
]

const defaultNotices: Prisma.NoticeSettingCreateInput[] = [
  { id: 'NS-0001', event: '设备告警', channel: '站内信', enabled: true, receivers: '设备主管,维修组', template: '设备 {device} 触发 {level} 告警', updatedAt: '' },
  { id: 'NS-0002', event: '设备告警', channel: '邮件', enabled: false, receivers: '设备主管', template: '设备 {device} 运行异常，请及时处理', updatedAt: '' },
  { id: 'NS-0003', event: '质检异常', channel: '站内信', enabled: true, receivers: '质量员,生产主管', template: '批次 {batch} 检出不良，请复核', updatedAt: '' },
  { id: 'NS-0004', event: '工单完工', channel: '站内信', enabled: true, receivers: '计划员', template: '工单 {order} 已完工', updatedAt: '' },
  { id: 'NS-0005', event: '能耗超标', channel: '邮件', enabled: false, receivers: '能源管理员', template: '车间 {workshop} 能耗超出基准', updatedAt: '' },
]

function buildQualityChecks(): Prisma.QualityCheckCreateInput[] {
  const list: Prisma.QualityCheckCreateInput[] = []
  const stages = ['来料', '首件', '巡检', '终检'] as const
  const results = ['合格', '合格', '合格', '合格', '返工', '报废'] as const
  const defects = ['', '尺寸超差', '表面划伤', '焊接不良', '装配错位']
  for (let i = 1; i <= 36; i++) {
    const batch = `BATCH-2026-${pad4(i)}`
    const stage = stages[(i - 1) % stages.length]
    const result = pick<typeof results[number]>(results)
    const samples = 20 + Math.floor(rnd() * 80)
    list.push({
      id: `QC-2026-${pad4(i)}`,
      batch,
      product: pick(products),
      line: pick(planLines),
      workOrder: `WO-2026-${pad4(1 + Math.floor(rnd() * 66))}`,
      stage,
      inspector: pick(owners),
      result,
      samples,
      defects: result === '合格' ? 0 : 1 + Math.floor(rnd() * Math.min(5, samples)),
      defectType: result === '合格' ? '' : pick(defects.slice(1)),
      remark: result === '合格' ? '各项指标符合标准' : '需按不良项处理',
      createdAt: `${dayLabel(-28 + i)} ${pad(8 + Math.floor(rnd() * 10))}:${pad(Math.floor(rnd() * 60))}:00`,
    })
  }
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

  const devices = buildDevices()
  let deviceCreated = 0
  for (const device of devices) {
    const existing = await prisma.device.findUnique({ where: { id: device.id }, select: { id: true } })
    if (!existing) {
      await prisma.device.create({ data: device })
      deviceCreated++
    }
  }

  let maintenanceCreated = 0
  for (const order of buildMaintenance(devices)) {
    const existing = await prisma.maintenanceOrder.findUnique({ where: { id: order.id }, select: { id: true } })
    if (!existing) {
      await prisma.maintenanceOrder.create({ data: order })
      maintenanceCreated++
    }
  }

  let energyCreated = 0
  for (const reading of buildEnergyReadings()) {
    const existing = await prisma.energyReading.findUnique({
      where: { date_workshop_type: { date: reading.date, workshop: reading.workshop, type: reading.type } },
      select: { id: true },
    })
    if (!existing) {
      await prisma.energyReading.create({ data: reading })
      energyCreated++
    }
  }

  // 配置类数据用 upsert：保留页面上已修改的值，只补缺失项
  for (const param of defaultParams) {
    await prisma.sysParam.upsert({ where: { key: param.key }, create: param, update: {} })
  }
  for (const dict of defaultDicts) {
    await prisma.dictItem.upsert({
      where: { type_value: { type: dict.type, value: dict.value } }, create: dict, update: {},
    })
  }
  for (const notice of defaultNotices) {
    await prisma.noticeSetting.upsert({ where: { id: notice.id }, create: notice, update: {} })
  }

  let qualityCreated = 0
  for (const check of buildQualityChecks()) {
    const existing = await prisma.qualityCheck.findUnique({ where: { id: check.id }, select: { id: true } })
    if (!existing) {
      await prisma.qualityCheck.create({ data: check })
      qualityCreated++
    }
  }

  console.log(`[seed] 菜单 ${await prisma.menu.count()} 条、角色 ${await prisma.role.count()} 条、用户 ${await prisma.user.count()} 条`)
  console.log(`[seed] 新增工单 ${orderCreated} 条、计划 ${planCreated} 条、任务 ${taskCreated} 条`)
  console.log(`[seed] 新增设备 ${deviceCreated} 台、维保 ${maintenanceCreated} 单、能耗读数 ${energyCreated} 条`)
  console.log(`[seed] 新增质检 ${qualityCreated} 条；参数 ${defaultParams.length} 项、字典 ${defaultDicts.length} 项、通知 ${defaultNotices.length} 项`)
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
