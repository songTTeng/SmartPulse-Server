/**
 * 角色与用户的默认配置（数据库行格式）。
 * 供 resetAccess() 恢复默认使用，字段与 prisma/seed.ts 保持一致。
 * menuKeys 在此已是 JSON 字符串（数据库存法）。
 */
export const defaultRoleRows = [
  { id: 'admin', name: '超级管理员', desc: '拥有全部菜单，权限不可修改', menuKeys: '["*"]', builtin: true, sortOrder: 0 },
  {
    id: 'production', name: '生产主管', desc: '首页、生产、设备与能源模块', sortOrder: 1, builtin: false,
    menuKeys: JSON.stringify([
      'Home', 'Production', 'ProductionOverview', 'WorkOrder',
      'Scheduling', 'PlanBoard', 'Dispatch',
      'Device', 'DeviceList', 'DeviceMonitor', 'Maintenance',
      'Energy', 'EnergyOverview', 'EnergyAnalysis',
      'Agent', 'AgentChat',
    ]),
  },
  {
    id: 'quality', name: '质检员', desc: '首页、质量与工单模块', sortOrder: 2, builtin: false,
    menuKeys: JSON.stringify([
      'Home', 'Quality', 'QualityCheck', 'Traceability',
      'Production', 'ProductionOverview', 'WorkOrder',
      'Agent', 'AgentChat',
    ]),
  },
  { id: 'operator', name: '操作员', desc: '首页、产线总览与 AI 助手', menuKeys: JSON.stringify(['Home', 'Production', 'ProductionOverview', 'Agent', 'AgentChat']), builtin: false, sortOrder: 3 },
]

export const defaultUserRows = [
  { id: 'u1', name: '宋腾', account: 'admin', roleId: 'admin', status: 'active', sortOrder: 0 },
  { id: 'u2', name: '李娜', account: 'lina', roleId: 'production', status: 'active', sortOrder: 1 },
  { id: 'u3', name: '王强', account: 'wangqiang', roleId: 'quality', status: 'active', sortOrder: 2 },
  { id: 'u4', name: '赵敏', account: 'zhaomin', roleId: 'operator', status: 'active', sortOrder: 3 },
]
