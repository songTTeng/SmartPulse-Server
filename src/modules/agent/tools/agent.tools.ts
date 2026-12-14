/**
 * 工具注册表：把现有 data 层的只读查询包装成 Function Calling 工具。
 * definitions 交给模型选工具，execute 由后端执行并只回传查询结果。
 */
import { getDevices, getDeviceMonitor } from '../../../data/device.data'
import { getEnergyAnalysis, getEnergyOverview } from '../../../data/energy.data'
import { getProduction } from '../../../data/production.data'
import { getChecks } from '../../../data/quality.data'
import { getWorkOrders } from '../../../data/workorder.data'

/** OpenAI 兼容的 tools 定义 */
export const toolDefinitions = [
  {
    type: 'function',
    function: {
      name: 'query_work_orders',
      description: '查询工单列表，可按状态、产线、优先级筛选。返回工单编号、名称、产线、数量、进度、状态、负责人。',
      parameters: {
        type: 'object',
        properties: {
          status: { type: 'string', description: '工单状态，如 生产中 / 待排产 / 已完工 / 已暂停 / 已取消' },
          line: { type: 'string', description: '产线名称，如 一号产线' },
          priority: { type: 'string', description: '优先级：紧急 / 高 / 中 / 低' },
        },
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'query_devices',
      description: '查询设备台账，可按状态、车间、类型筛选。返回设备名称、编号、状态、健康度、负载、温度、责任人。',
      parameters: {
        type: 'object',
        properties: {
          status: { type: 'string', description: '设备状态：运行 / 待机 / 故障 / 停用' },
          workshop: { type: 'string', description: '所属车间，如 冲压车间' },
        },
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'query_device_monitor',
      description: '查询设备运行监控快照，包含实时告警设备、负载与温度异常。无需参数。',
      parameters: { type: 'object', properties: {} },
    },
  },
  {
    type: 'function',
    function: {
      name: 'query_energy',
      description: '查询能耗数据。不传参数返回近 14 天总览；传日期/车间返回分析结果。',
      parameters: {
        type: 'object',
        properties: {
          date: { type: 'string', description: '日期 YYYY-MM-DD' },
          workshop: { type: 'string', description: '车间名称' },
        },
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'query_quality',
      description: '查询质检记录，可按判定结果、批次、工序筛选。返回批次、产品、工序、判定、不良数。',
      parameters: {
        type: 'object',
        properties: {
          result: { type: 'string', description: '判定结果：合格 / 返工 / 报废' },
          batch: { type: 'string', description: '生产批次号' },
          stage: { type: 'string', description: '检验工序：来料 / 首件 / 巡检 / 终检' },
        },
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'query_production_overview',
      description: '查询产线总览，包含各产线产量、进度、OEE 与告警。无需参数。',
      parameters: { type: 'object', properties: {} },
    },
  },
] as const

type ToolArgs = Record<string, string | undefined>

/** 工具执行器：白名单分发，未知工具返回错误字符串交给模型处理 */
export async function executeTool(name: string, args: ToolArgs): Promise<string> {
  switch (name) {
    case 'query_work_orders': {
      const list = await getWorkOrders({
        status: args.status, line: args.line, priority: args.priority,
      } as never)
      // 只回传模型解读所需字段，避免整表文本撑大上下文
      return JSON.stringify(list.slice(0, 20).map((o) => ({
        id: o.id, name: o.name, line: o.line, qty: o.qty, done: o.done,
        status: o.status, priority: o.priority, owner: o.owner, planEnd: o.planEnd,
      })))
    }
    case 'query_devices': {
      const list = await getDevices({ status: args.status, workshop: args.workshop } as never)
      return JSON.stringify(list.slice(0, 20).map((d) => ({
        id: d.id, name: d.name, workshop: d.workshop, status: d.status,
        health: d.health, load: d.load, temperature: d.temperature, owner: d.owner,
      })))
    }
    case 'query_device_monitor': {
      const snapshot = await getDeviceMonitor()
      return JSON.stringify(snapshot)
    }
    case 'query_energy': {
      const data = args.date || args.workshop
        ? await getEnergyAnalysis({ date: args.date, workshop: args.workshop } as never)
        : await getEnergyOverview()
      return JSON.stringify(data)
    }
    case 'query_quality': {
      const list = await getChecks({
        result: args.result, batch: args.batch, stage: args.stage,
      } as never)
      return JSON.stringify(list.slice(0, 20).map((c) => ({
        id: c.id, batch: c.batch, product: c.product, stage: c.stage,
        result: c.result, samples: c.samples, defects: c.defects, defectType: c.defectType,
      })))
    }
    case 'query_production_overview':
      return JSON.stringify(getProduction())
    default:
      return JSON.stringify({ error: `未知工具: ${name}` })
  }
}
