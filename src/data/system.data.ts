/**
 * 菜单 / 角色 / 用户内存数据仓库。
 * 复刻前端 config/menu.ts + config/permission.ts 的默认配置与校验规则，
 * 把 localStorage 状态搬到服务端，前端切真实接口后管理操作仍然生效。
 */
import { BizError } from '../common/filters/all-exception.filter'
import type {
  MenuManageItem, MenuUpdatePayload, MenuCreatePayload,
  SysRole, SysUser, CurrentUserView, RoleMenuPayload, UserRolePayload,
} from '../types/business.types'

interface BaseMenu {
  key: string
  title: string
  type: 'group' | 'item'
  parentKey: string
  children?: BaseMenu[]
}

const baseMenus: BaseMenu[] = [
  { key: 'Home', title: '首页', type: 'item', parentKey: '' },
  {
    key: 'Production', title: '生产管理', type: 'group', parentKey: '',
    children: [
      { key: 'ProductionOverview', title: '产线总览', type: 'item', parentKey: 'Production' },
      { key: 'WorkOrder', title: '工单管理', type: 'item', parentKey: 'Production' },
      {
        key: 'Scheduling', title: '排程调度', type: 'group', parentKey: 'Production',
        children: [
          { key: 'PlanBoard', title: '计划看板', type: 'item', parentKey: 'Scheduling' },
          { key: 'Dispatch', title: '任务派发', type: 'item', parentKey: 'Scheduling' },
        ],
      },
    ],
  },
  {
    key: 'Device', title: '设备管理', type: 'group', parentKey: '',
    children: [
      { key: 'DeviceList', title: '设备台账', type: 'item', parentKey: 'Device' },
      { key: 'DeviceMonitor', title: '运行监控', type: 'item', parentKey: 'Device' },
      { key: 'Maintenance', title: '维保工单', type: 'item', parentKey: 'Device' },
    ],
  },
  {
    key: 'Energy', title: '能源管理', type: 'group', parentKey: '',
    children: [
      { key: 'EnergyOverview', title: '能耗总览', type: 'item', parentKey: 'Energy' },
      { key: 'EnergyAnalysis', title: '能耗分析', type: 'item', parentKey: 'Energy' },
    ],
  },
  {
    key: 'Quality', title: '质量管理', type: 'group', parentKey: '',
    children: [
      { key: 'QualityCheck', title: '质检记录', type: 'item', parentKey: 'Quality' },
      { key: 'Traceability', title: '质量追溯', type: 'item', parentKey: 'Quality' },
    ],
  },
  {
    key: 'System', title: '系统管理', type: 'group', parentKey: '',
    children: [
      { key: 'MenuManage', title: '菜单管理', type: 'item', parentKey: 'System' },
      { key: 'UserManage', title: '用户管理', type: 'item', parentKey: 'System' },
      { key: 'RoleManage', title: '角色权限', type: 'item', parentKey: 'System' },
      {
        key: 'Config', title: '配置中心', type: 'group', parentKey: 'System',
        children: [
          { key: 'ParamConfig', title: '参数配置', type: 'item', parentKey: 'Config' },
          { key: 'DictConfig', title: '数据字典', type: 'item', parentKey: 'Config' },
          { key: 'NoticeConfig', title: '通知设置', type: 'item', parentKey: 'Config' },
        ],
      },
    ],
  },
]

const defaultRoles: SysRole[] = [
  { id: 'admin', name: '超级管理员', desc: '拥有全部菜单，权限不可修改', menuKeys: ['*'], builtin: true },
  {
    id: 'production', name: '生产主管', desc: '首页、生产、设备与能源模块',
    menuKeys: [
      'Home', 'Production', 'ProductionOverview', 'WorkOrder',
      'Scheduling', 'PlanBoard', 'Dispatch',
      'Device', 'DeviceList', 'DeviceMonitor', 'Maintenance',
      'Energy', 'EnergyOverview', 'EnergyAnalysis',
    ],
  },
  {
    id: 'quality', name: '质检员', desc: '首页、质量与工单模块',
    menuKeys: [
      'Home', 'Quality', 'QualityCheck', 'Traceability',
      'Production', 'ProductionOverview', 'WorkOrder',
    ],
  },
  { id: 'operator', name: '操作员', desc: '仅首页与产线总览', menuKeys: ['Home', 'Production', 'ProductionOverview'] },
]

const defaultUsers: SysUser[] = [
  { id: 'u1', name: '张伟', account: 'admin', roleId: 'admin', status: 'active' },
  { id: 'u2', name: '李娜', account: 'lina', roleId: 'production', status: 'active' },
  { id: 'u3', name: '王强', account: 'wangqiang', roleId: 'quality', status: 'active' },
  { id: 'u4', name: '赵敏', account: 'zhaomin', roleId: 'operator', status: 'active' },
]

// ---- 可变状态 ----
let customMenus: BaseMenu[] = []
interface MenuOverride { title?: string; order?: number; enabled?: boolean }
let overrides = new Map<string, MenuOverride>()
let parentOverrides = new Map<string, string>()
let roles: SysRole[] = structuredClone(defaultRoles)
let users: SysUser[] = structuredClone(defaultUsers)
let currentUserId = 'u1'

function allBase(): BaseMenu[] {
  const flat = (list: BaseMenu[]): BaseMenu[] =>
    list.flatMap((m) => [m, ...(m.children ? flat(m.children) : [])])
  return [...flat(baseMenus), ...customMenus]
}

function findPath(key: string): BaseMenu[] {
  const walk = (list: BaseMenu[], path: BaseMenu[]): BaseMenu[] | null => {
    for (const m of list) {
      const next = [...path, m]
      if (m.key === key) return next
      if (m.children) {
        const found = walk(m.children, next)
        if (found) return found
      }
    }
    return null
  }
  return walk(baseMenus, []) ?? walk(customMenus, []) ?? []
}

export function getMenus(): MenuManageItem[] {
  const result: MenuManageItem[] = []
  const walk = (list: BaseMenu[], level: number) => {
    const sorted = [...list].sort((a, b) =>
      (overrides.get(a.key)?.order ?? 0) - (overrides.get(b.key)?.order ?? 0)
      || list.indexOf(a) - list.indexOf(b))
    sorted.forEach((item, idx) => {
      const o = overrides.get(item.key)
      const parentKey = parentOverrides.get(item.key) ?? item.parentKey
      result.push({
        key: item.key,
        title: o?.title ?? item.title,
        parentKey,
        level,
        type: item.type,
        order: o?.order ?? idx,
        enabled: o?.enabled ?? true,
      })
      if (item.children?.length) walk(item.children, level + 1)
    })
  }
  walk(baseMenus, 0)
  customMenus.forEach((m) => {
    const o = overrides.get(m.key)
    result.push({
      key: m.key,
      title: o?.title ?? m.title,
      parentKey: parentOverrides.get(m.key) ?? m.parentKey,
      level: findPath(m.parentKey).length,
      type: m.type,
      order: o?.order ?? 99,
      enabled: o?.enabled ?? true,
    })
  })
  return result
}

export function createMenu(payload: MenuCreatePayload): MenuManageItem[] {
  const key = payload.key.trim()
  const title = payload.title.trim()
  if (!key || !title) throw new BizError('菜单标识和名称不能为空')
  if (allBase().some((m) => m.key === key)) throw new BizError(`菜单标识 ${key} 已存在`)
  if (payload.parentKey && !allBase().some((m) => m.key === payload.parentKey)) {
    throw new BizError('上级菜单不存在')
  }
  customMenus.push({ key, title, parentKey: payload.parentKey, type: payload.type })
  return getMenus()
}

export function updateMenu(payload: MenuUpdatePayload): MenuManageItem {
  if (payload.key === 'MenuManage' && !payload.enabled) {
    throw new BizError('不能停用菜单管理自身')
  }
  if (payload.parentKey !== undefined) {
    const current = getMenus().find((m) => m.key === payload.key)
    if (payload.parentKey && current && payload.parentKey !== current.parentKey) {
      const target = allBase().find((m) => m.key === payload.parentKey)
      if (!target) throw new BizError('上级菜单不存在')
      if (target.type !== 'group') throw new BizError('上级菜单必须是分组')
      if (findPath(payload.parentKey).some((m) => m.key === payload.key)) {
        throw new BizError('不能移动到自身或其子菜单下')
      }
    }
    parentOverrides.set(payload.key, payload.parentKey)
  }
  overrides.set(payload.key, { title: payload.title, order: payload.order, enabled: payload.enabled })
  return getMenus().find((m) => m.key === payload.key)!
}

export function reorderMenus(keys: string[]): MenuManageItem[] {
  keys.forEach((key, order) => {
    const prev = overrides.get(key)
    overrides.set(key, { ...prev, order })
  })
  return getMenus()
}

export function resetMenus(): MenuManageItem[] {
  customMenus = []
  overrides = new Map()
  parentOverrides = new Map()
  return getMenus()
}

export function getRoles(): SysRole[] { return structuredClone(roles) }
export function getUsers(): SysUser[] { return structuredClone(users) }

export function getCurrentUser(): CurrentUserView {
  const user = users.find((u) => u.id === currentUserId) ?? defaultUsers[0]
  const role = roles.find((r) => r.id === user.roleId) ?? defaultRoles[0]
  return { ...user, roleName: role.name }
}

export function saveRoleMenus(payload: RoleMenuPayload): SysRole[] {
  const role = roles.find((r) => r.id === payload.id)
  if (!role) throw new BizError('角色不存在')
  if (role.builtin) throw new BizError('内置管理员角色权限不可修改')
  roles = roles.map((r) => (r.id === payload.id ? { ...r, menuKeys: payload.menuKeys } : r))
  return structuredClone(roles)
}

export function changeUserRole(payload: UserRolePayload): SysUser[] {
  if (!roles.some((r) => r.id === payload.roleId)) throw new BizError('角色不存在')
  users = users.map((u) => (u.id === payload.id ? { ...u, roleId: payload.roleId } : u))
  return structuredClone(users)
}

export function switchCurrentUser(id: string): CurrentUserView {
  const user = users.find((u) => u.id === id)
  if (!user || user.status !== 'active') throw new BizError('用户不存在或已停用')
  currentUserId = id
  return getCurrentUser()
}

export function resetAccess(): { roles: SysRole[]; users: SysUser[]; current: CurrentUserView } {
  roles = structuredClone(defaultRoles)
  users = structuredClone(defaultUsers)
  currentUserId = 'u1'
  return { roles: structuredClone(roles), users: structuredClone(users), current: getCurrentUser() }
}
