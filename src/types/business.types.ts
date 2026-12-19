/** 业务类型：与前端 src/api/types.ts、config/permission.ts 一一对应 */

/** 服务端分页通用结构：list 为当前页数据，total 为筛选后的总条数 */
export interface PageResult<T> { list: T[]; total: number }
/** 服务端分页通用入参 */
export interface PageParams { page: number; pageSize: number }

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

/** 通用附件：文件/图片上传后落库的结构，前后端共用 */
export interface Attachment {
  uid: string        // 客户端生成唯一标识，便于列表 key 与删除
  name: string       // 原始文件名
  url: string        // 访问地址，如 /uploads/2026/12/xxx.png
  size: number       // 字节数
  mime: string       // MIME 类型
}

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
  attachments: Attachment[]
}

export interface WorkOrderQuery {
  no?: string; name?: string; line?: string; status?: string
  priority?: string; startDate?: string; endDate?: string
}

/** 新建工单参数：编号由服务端生成，done 固定为 0 */
export interface WorkOrderPayload {
  name: string
  product: string
  line: string
  qty: number
  status: OrderStatus
  priority: OrderPriority
  owner: string
  planEnd: string
  attachments?: Attachment[]
}

/** 编辑工单参数：编号创建后不可改，进度可维护 */
export interface WorkOrderUpdatePayload extends WorkOrderPayload {
  id: string
  done: number
}

export interface WorkOrderImportResult {
  total: number
  success: number
  fail: number
  errors: Array<{ row: number; message: string }>
}

// ============ 计划看板 / 任务派发（与前端 types.ts 联合类型一致）============
export type PlanStatus = '待排产' | '已排产' | '生产中' | '已完成'
export type DispatchStatus = '待接单' | '执行中' | '已完成' | '已取消'

/** 生产计划：taskId 由查询层根据未取消任务实时推导，非库字段 */
export interface ProductionPlan {
  id: string
  title: string
  product: string
  line: string
  qty: number
  done: number
  status: PlanStatus
  priority: OrderPriority
  owner: string
  planStart: string
  planEnd: string
  taskId?: string
}

/** 派发任务 */
export interface DispatchTask {
  id: string
  planId: string
  title: string
  line: string
  assignee: string
  priority: OrderPriority
  deadline: string
  status: DispatchStatus
  progress: number
  remark: string
  createdAt: string
}

export interface PlanQuery {
  keyword?: string; line?: string; status?: string; priority?: string
  startDate?: string; endDate?: string
}
export interface TaskQuery {
  keyword?: string; assignee?: string; status?: string; priority?: string
}

/** 新建派发任务参数：标题留空时取计划标题 */
export interface TaskDispatchPayload {
  planId: string
  assignee: string
  priority: OrderPriority
  deadline: string
  remark: string
  title?: string
}

/** 编辑派发任务参数：关联计划与标题创建后不再修改 */
export interface TaskUpdatePayload {
  id: string
  assignee: string
  priority: OrderPriority
  deadline: string
  remark: string
}

/** 任务状态流转参数 */
export interface TaskStatusPayload {
  id: string
  status: DispatchStatus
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

// ============ 设备台账 / 运行监控 ============
export type DeviceState = '运行' | '待机' | '故障' | '停用'

export interface Device {
  id: string
  name: string
  code: string
  type: string
  workshop: string
  line: string
  model: string
  vendor: string
  installedAt: string
  status: DeviceState
  owner: string
  runtimeHours: number
  health: number
  load: number
  temperature: number
  vibration: number
  lastMaintenance: string
}

export interface DeviceQuery {
  keyword?: string; workshop?: string; line?: string; type?: string; status?: string
}

/** 新建 / 编辑设备：id 由服务端生成，创建后不可改 */
export interface DevicePayload {
  name: string
  code: string
  type: string
  workshop: string
  line: string
  model: string
  vendor: string
  installedAt: string
  status: DeviceState
  owner: string
  lastMaintenance: string
}

export interface DeviceStatusPayload {
  id: string
  status: DeviceState
}

/** 运行监控快照：读数每次请求生成，状态来自台账 */
export interface DeviceMonitor {
  summary: Array<{ label: string; value: number; color: string }>
  items: Array<{
    id: string; name: string; code: string; workshop: string; line: string
    status: DeviceState; load: number; temperature: number; vibration: number
    health: number; runtimeHours: number; updatedAt: string
  }>
  alerts: Array<{ id: string; time: string; device: string; text: string; level: 'warn' | 'danger' }>
}

// ============ 维保工单 ============
export type MaintenanceStatus = '待处理' | '处理中' | '已完成' | '已关闭'
export type MaintenancePriority = '紧急' | '高' | '中' | '低'

export interface MaintenanceOrder {
  id: string
  title: string
  deviceId: string
  deviceName: string
  type: string
  assignee: string
  priority: MaintenancePriority
  status: MaintenanceStatus
  planDate: string
  finishDate: string
  description: string
  createdAt: string
}

export interface MaintenanceQuery {
  keyword?: string; deviceId?: string; status?: string; priority?: string; assignee?: string
}

export interface MaintenancePayload {
  title: string
  deviceId: string
  type: string
  assignee: string
  priority: MaintenancePriority
  planDate: string
  description: string
}

export interface MaintenanceStatusPayload {
  id: string
  status: MaintenanceStatus
}

// ============ 能耗总览 / 能耗分析 ============
export type EnergyType = '电力' | '天然气' | '压缩空气' | '蒸汽'

export interface EnergyReading {
  id: number
  date: string
  workshop: string
  type: EnergyType
  value: number
  baseline: number
}

export interface EnergyQuery {
  startDate?: string; endDate?: string; workshop?: string; type?: string
}

export interface EnergyOverview {
  kpis: Array<{ label: string; value: number; unit: string; change: string; direction: 'up' | 'down' }>
  trendLabels: string[]
  trendActual: number[]
  trendBaseline: number[]
  types: Array<{ name: string; value: number }>
  workshops: Array<{ name: string; value: number; baseline: number }>
  efficiency: number
  carbon: number
  alerts: Array<{ date: string; text: string; level: 'info' | 'warn' }>
  flow: EnergyFlow
}

export interface EnergyAnalysis {
  labels: string[]
  actual: number[]
  baseline: number[]
  total: number
  saved: number
  peak: { label: string; value: number }
  workshopCompare: Array<{ name: string; actual: number; baseline: number; rate: number }>
  typeShare: Array<{ name: string; value: number }>
  anomalies: Array<{ date: string; workshop: string; text: string; deviation: number }>
  deviation: EnergyDeviation[]
}

/** 日期 × 车间交叉矩阵：每格是该日该车间实际能耗相对基准的偏离率 */
export interface EnergyDeviation {
  date: string
  workshop: string
  actual: number
  baseline: number
  rate: number
}

/** 能源流向：来源与车间为节点，links 为两者的实际读数合计 */
export interface EnergyFlow {
  sources: Array<{ name: string; value: number }>
  workshops: Array<{ name: string; value: number }>
  links: Array<{ source: string; target: string; value: number }>
  total: number
}

// ============ 质检记录 / 质量追溯 ============
export type QualityResult = '合格' | '返工' | '报废'
export type QualityStage = '来料' | '首件' | '巡检' | '终检'

export interface QualityCheck {
  id: string
  batch: string
  product: string
  line: string
  workOrder: string
  stage: QualityStage
  inspector: string
  result: QualityResult
  samples: number
  defects: number
  defectType: string
  remark: string
  createdAt: string
}

export interface QualityQuery {
  keyword?: string
  batch?: string
  result?: string
  stage?: string
  line?: string
}

export interface QualityPayload {
  batch: string
  product: string
  line: string
  workOrder: string
  stage: QualityStage
  inspector: string
  result: QualityResult
  samples: number
  defects: number
  defectType: string
  remark: string
}
export interface QualityUpdatePayload extends QualityPayload { id: string }
export interface QualityResultPayload { id: string; result: QualityResult }

/** 质量追溯：按批次聚合工序链与质检记录 */
export interface Traceability {
  batch: string
  product: string
  line: string
  workOrder: string
  producedAt: string
  stages: Array<{ name: string; time: string; operator: string; status: 'done' | 'current' | 'pending' }>
  checks: QualityCheck[]
  summary: { total: number; passed: number; rework: number; scrap: number; passRate: number }
}

// ============ 参数配置 / 数据字典 / 通知设置 ============
export type ParamGroup = '生产' | '质量' | '设备' | '系统'
export type ParamValueType = 'string' | 'number' | 'boolean'

export interface SysParam {
  key: string
  name: string
  group: ParamGroup
  value: string
  valueType: ParamValueType
  description: string
  updatedAt: string
}
export interface ParamPayload {
  key: string
  name: string
  group: ParamGroup
  value: string
  valueType: ParamValueType
  description: string
}

export interface DictItem {
  id: number
  type: string
  label: string
  value: string
  sortOrder: number
  enabled: boolean
  remark: string
}
export interface DictPayload {
  type: string
  label: string
  value: string
  sortOrder: number
  enabled: boolean
  remark: string
}
export interface DictUpdatePayload extends DictPayload { id: number }

export interface NoticeSetting {
  id: string
  event: string
  channel: string
  enabled: boolean
  receivers: string
  template: string
  updatedAt: string
}
export interface NoticePayload {
  event: string
  channel: string
  enabled: boolean
  receivers: string
  template: string
}
export interface NoticeUpdatePayload extends NoticePayload { id: string }

// ============ 角色管理（在原有菜单授权基础上补增删改）============
export interface RolePayload { name: string; desc: string }
export interface RoleUpdatePayload extends RolePayload { id: string }
