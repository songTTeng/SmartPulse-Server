/**
 * 内置菜单的默认配置（拍平后的行）。
 * 与 prisma/seed.ts 里的 baseMenus 保持一致，供 resetMenus() 恢复默认使用。
 * 抽成独立文件是为了让 reset 逻辑与 seed 逻辑共享同一份"默认真相"。
 */
export const baseMenuRows = [
  { key: 'Home', title: '首页', parentKey: '', type: 'item', order: 0, enabled: true, isCustom: false },
  { key: 'Production', title: '生产管理', parentKey: '', type: 'group', order: 1, enabled: true, isCustom: false },
  { key: 'ProductionOverview', title: '产线总览', parentKey: 'Production', type: 'item', order: 0, enabled: true, isCustom: false },
  { key: 'WorkOrder', title: '工单管理', parentKey: 'Production', type: 'item', order: 1, enabled: true, isCustom: false },
  // 新增工单录入页不作为菜单，由工单管理页的新增/编辑/查看按钮跳转进入
  { key: 'Scheduling', title: '排程调度', parentKey: 'Production', type: 'group', order: 3, enabled: true, isCustom: false },
  { key: 'PlanBoard', title: '计划看板', parentKey: 'Scheduling', type: 'item', order: 0, enabled: true, isCustom: false },
  { key: 'Dispatch', title: '任务派发', parentKey: 'Scheduling', type: 'item', order: 1, enabled: true, isCustom: false },
  { key: 'Device', title: '设备管理', parentKey: '', type: 'group', order: 2, enabled: true, isCustom: false },
  { key: 'DeviceList', title: '设备台账', parentKey: 'Device', type: 'item', order: 0, enabled: true, isCustom: false },
  { key: 'DeviceMonitor', title: '运行监控', parentKey: 'Device', type: 'item', order: 1, enabled: true, isCustom: false },
  { key: 'Maintenance', title: '维保工单', parentKey: 'Device', type: 'item', order: 2, enabled: true, isCustom: false },
  { key: 'Energy', title: '能源管理', parentKey: '', type: 'group', order: 3, enabled: true, isCustom: false },
  { key: 'EnergyOverview', title: '能耗总览', parentKey: 'Energy', type: 'item', order: 0, enabled: true, isCustom: false },
  { key: 'EnergyAnalysis', title: '能耗分析', parentKey: 'Energy', type: 'item', order: 1, enabled: true, isCustom: false },
  { key: 'Quality', title: '质量管理', parentKey: '', type: 'group', order: 4, enabled: true, isCustom: false },
  { key: 'QualityCheck', title: '质检记录', parentKey: 'Quality', type: 'item', order: 0, enabled: true, isCustom: false },
  { key: 'Traceability', title: '质量追溯', parentKey: 'Quality', type: 'item', order: 1, enabled: true, isCustom: false },
  { key: 'Agent', title: '智能体', parentKey: '', type: 'group', order: 5, enabled: true, isCustom: false },
  { key: 'AgentChat', title: 'AI 助手', parentKey: 'Agent', type: 'item', order: 0, enabled: true, isCustom: false },
  { key: 'System', title: '系统管理', parentKey: '', type: 'group', order: 6, enabled: true, isCustom: false },
  { key: 'MenuManage', title: '菜单管理', parentKey: 'System', type: 'item', order: 0, enabled: true, isCustom: false },
  { key: 'UserManage', title: '用户管理', parentKey: 'System', type: 'item', order: 1, enabled: true, isCustom: false },
  { key: 'RoleManage', title: '角色权限', parentKey: 'System', type: 'item', order: 2, enabled: true, isCustom: false },
  { key: 'Config', title: '配置中心', parentKey: 'System', type: 'group', order: 3, enabled: true, isCustom: false },
  { key: 'ParamConfig', title: '参数配置', parentKey: 'Config', type: 'item', order: 0, enabled: true, isCustom: false },
  { key: 'DictConfig', title: '数据字典', parentKey: 'Config', type: 'item', order: 1, enabled: true, isCustom: false },
  { key: 'NoticeConfig', title: '通知设置', parentKey: 'Config', type: 'item', order: 2, enabled: true, isCustom: false },
]
