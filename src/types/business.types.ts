/** 业务类型：与前端 src/api/types.ts、config/permission.ts 一一对应 */

export interface Metric { label: string; value: number; unit: string; change: string; direction: 'up' | 'down' }
export interface Alert { time: string; text: string; level: 'info' | 'warn' | 'danger' }

export interface DashboardData {
  metrics: Metric[]
  trendHours: string[]
  trendActual: number[]
  trendPlan: number[]
  workshops: string[]
  workshopValues: number[]
  energy: Array<{ name: string; value: number }>
  radar: Array<{ name: string; value: number; max: number }>
  rank: Array<{ name: string; value: number }>
  alerts: Alert[]
  ticker: string[]
  stageStats: Array<{ label: string; value: string }>
}

export interface HomeRealtime {
  kpiValues: number[]
  sparks: number[][]
  bars: Array<{ label: string; value: number; c1: string; c2: string }>
  rings: Array<{ label: string; value: number; color: string }>
  throughput: number
  timeLabels: string[]
  flowData: number[]
}

export type LineState = 'run' | 'idle' | 'alarm'
export type EventLevel = 'info' | 'warn' | 'done'

export interface ProductionOverview {
  kpiValues: number[]
  sparks: number[][]
  lines: Array<{
    name: string; order: string; state: LineState; takt: number
    output: number; progress: number; oee: number
  }>
  events: Array<{ id: number; time: string; line: string; text: string; level: EventLevel }>
  throughput: number
  trendLabels: string[]
  trendActual: number[]
  trendTarget: number[]
  funnelStages: Array<{ name: string; value: number }>
}

export type OrderStatus = '生产中' | '待排产' | '已完工' | '已暂停' | '已取消'
export type OrderPriority = '紧急' | '高' | '中' | '低'

export interface WorkOrder {
  id: string
  name: string
  product: string
  line: string
  qty: number
  done: number
  status: OrderStatus
  priority: OrderPriority
  owner: string
  planEnd: string
}

export interface WorkOrderQuery {
  no?: string; name?: string; line?: string; status?: string
  priority?: string; startDate?: string; endDate?: string
}

export interface WorkOrderImportResult {
  total: number
  success: number
  fail: number
  errors: Array<{ row: number; message: string }>
}

export interface SysRole {
  id: string; name: string; desc: string; menuKeys: string[]; builtin?: boolean
}
export interface SysUser {
  id: string; name: string; account: string; roleId: string; status: 'active' | 'disabled'
}
export interface CurrentUserView extends SysUser { roleName: string }
export interface RoleMenuPayload { id: string; menuKeys: string[] }
export interface UserRolePayload { id: string; roleId: string }

export interface MenuManageItem {
  key: string; title: string; parentKey: string; level: number
  type: 'group' | 'item'; order: number; enabled: boolean
}
export interface MenuUpdatePayload {
  key: string; title: string; order: number; enabled: boolean; parentKey?: string
}
export interface MenuCreatePayload {
  key: string; title: string; parentKey: string; type: 'group' | 'item'
}
