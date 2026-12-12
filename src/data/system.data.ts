/**
 * 菜单 / 角色 / 用户仓库。菜单以 parentKey 拍平存储，
 * 层级与祖先链在内存中按父链计算，避免逐行回查数据库。
 */
import { type Menu, type Role, type User } from '@prisma/client'
import { BizError } from '../common/filters/all-exception.filter'
import { prisma } from '../database/prisma.client'
import { baseMenuRows } from './menu.defaults'
import { defaultRoleRows, defaultUserRows } from './system.defaults'
import type {
  MenuManageItem, MenuUpdatePayload, MenuCreatePayload,
  SysRole, SysUser, CurrentUserView, RoleMenuPayload, UserRolePayload,
  RolePayload, RoleUpdatePayload,
} from '../types/business.types'

// ---------- 内部辅助 ----------

type MenuMap = Map<string, Menu>

const loadMenus = () => prisma.menu.findMany({ orderBy: [{ order: 'asc' }, { key: 'asc' }] })

/** 沿 parentKey 上溯算出层级，顶层为 0 */
function menuLevel(key: string, rows: MenuMap): number {
  let level = 0
  let node = rows.get(key)
  while (node?.parentKey) {
    level++
    node = rows.get(node.parentKey)
  }
  return level
}

/** 判断 ancestor 是否等于 key 或位于其父链上，用于阻止把菜单移到自身子树 */
function isSelfOrAncestor(ancestor: string, key: string, rows: MenuMap): boolean {
  let node = rows.get(key)
  while (node) {
    if (node.key === ancestor) return true
    node = node.parentKey ? rows.get(node.parentKey) : undefined
  }
  return false
}

function toRole(row: Role): SysRole {
  return {
    id: row.id, name: row.name, desc: row.desc,
    menuKeys: JSON.parse(row.menuKeys) as string[],
    builtin: row.builtin,
  }
}

function toUser(row: User): SysUser {
  return {
    id: row.id, name: row.name, account: row.account,
    roleId: row.roleId, status: row.status as SysUser['status'],
  }
}

// ---------- 菜单 ----------

/** 查询菜单列表：按 order、key 排序，level 由父链计算。 */
export async function getMenus(): Promise<MenuManageItem[]> {
  const rows = await loadMenus()
  const byKey = new Map(rows.map((row) => [row.key, row]))
  return rows.map((row) => ({
    key: row.key,
    title: row.title,
    parentKey: row.parentKey,
    level: menuLevel(row.key, byKey),
    type: row.type as MenuManageItem['type'],
    order: row.order,
    enabled: row.enabled,
  }))
}

/** 新增菜单：key 唯一、父级必须存在，追加到同级末尾并标记 isCustom */
export async function createMenu(payload: MenuCreatePayload): Promise<MenuManageItem[]> {
  const key = payload.key.trim()
  const title = payload.title.trim()
  if (!key || !title) throw new BizError('菜单标识和名称不能为空')

  const existing = await prisma.menu.findUnique({ where: { key } })
  if (existing) throw new BizError(`菜单标识 ${key} 已存在`)
  if (payload.parentKey) {
    const parent = await prisma.menu.findUnique({ where: { key: payload.parentKey } })
    if (!parent) throw new BizError('上级菜单不存在')
  }

  // 新菜单追加到同级末尾：取当前最大 order + 1
  const siblings = await prisma.menu.findMany({
    where: { parentKey: payload.parentKey },
    orderBy: { order: 'desc' },
    take: 1,
  })
  await prisma.menu.create({
    data: {
      key,
      title,
      parentKey: payload.parentKey,
      type: payload.type,
      order: (siblings[0]?.order ?? -1) + 1,
      enabled: true,
      isCustom: true,
    },
  })
  return getMenus()
}

/** 编辑菜单：处理改名/排序/启停/移动父级，含完整的业务校验 */
export async function updateMenu(payload: MenuUpdatePayload): Promise<MenuManageItem> {
  if (payload.key === 'MenuManage' && !payload.enabled) {
    throw new BizError('不能停用菜单管理自身')
  }

  const current = await prisma.menu.findUnique({ where: { key: payload.key } })
  if (!current) throw new BizError('菜单不存在')

  // 若指定了父级且与当前不同，校验父级存在、是分组、且不是自己的子孙
  if (payload.parentKey !== undefined && payload.parentKey && payload.parentKey !== current.parentKey) {
    const target = await prisma.menu.findUnique({ where: { key: payload.parentKey } })
    if (!target) throw new BizError('上级菜单不存在')
    if (target.type !== 'group') throw new BizError('上级菜单必须是分组')
    const byKey = new Map((await loadMenus()).map((row) => [row.key, row]))
    if (isSelfOrAncestor(payload.key, payload.parentKey, byKey)) {
      throw new BizError('不能移动到自身或其子菜单下')
    }
  }

  await prisma.menu.update({
    where: { key: payload.key },
    data: {
      title: payload.title,
      order: payload.order,
      enabled: payload.enabled,
      ...(payload.parentKey !== undefined ? { parentKey: payload.parentKey } : {}),
    },
  })
  return (await getMenus()).find((m) => m.key === payload.key)!
}

/** 重新排序：按传入的 key 顺序依次写入 order 值 */
export async function reorderMenus(keys: string[]): Promise<MenuManageItem[]> {
  for (let order = 0; order < keys.length; order++) {
    await prisma.menu.updateMany({ where: { key: keys[order] }, data: { order } })
  }
  return getMenus()
}

/** 重置菜单：删除自定义项，内置项恢复为默认配置 */
export async function resetMenus(): Promise<MenuManageItem[]> {
  await prisma.menu.deleteMany({ where: { isCustom: true } })
  for (const m of baseMenuRows) {
    await prisma.menu.upsert({
      where: { key: m.key },
      create: m,
      update: { title: m.title, parentKey: m.parentKey, type: m.type, order: m.order, enabled: true },
    })
  }
  return getMenus()
}

// ---------- 角色 ----------

export async function getRoles(): Promise<SysRole[]> {
  const rows = await prisma.role.findMany({ orderBy: { sortOrder: 'asc' } })
  return rows.map(toRole)
}

/** 修改角色菜单权限：内置 admin 角色不可改，其余落库 */
export async function saveRoleMenus(payload: RoleMenuPayload): Promise<SysRole[]> {
  const row = await prisma.role.findUnique({ where: { id: payload.id } })
  if (!row) throw new BizError('角色不存在')
  if (row.builtin) throw new BizError('内置管理员角色权限不可修改')

  await prisma.role.update({
    where: { id: payload.id },
    data: { menuKeys: JSON.stringify(payload.menuKeys) },
  })
  return getRoles()
}

/** 新增角色：id 自动生成，菜单权限初始为空 */
export async function createRole(payload: RolePayload): Promise<SysRole[]> {
  const name = payload.name.trim()
  if (!name) throw new BizError('角色名称不能为空')
  const existing = await prisma.role.findFirst({ where: { name }, select: { id: true } })
  if (existing) throw new BizError(`角色 ${name} 已存在`)

  let index = (await prisma.role.count()) + 1
  while (await prisma.role.findUnique({ where: { id: `role-${index}` }, select: { id: true } })) index++
  await prisma.role.create({
    data: {
      id: `role-${index}`, name, desc: payload.desc.trim(),
      menuKeys: '[]', builtin: false, sortOrder: 100 + index,
    },
  })
  return getRoles()
}

/** 编辑角色：内置角色只改名称/描述，权限仍由 /roles/menus 单独控制 */
export async function updateRole(payload: RoleUpdatePayload): Promise<SysRole[]> {
  const row = await prisma.role.findUnique({ where: { id: payload.id } })
  if (!row) throw new BizError('角色不存在')
  if (!payload.name.trim()) throw new BizError('角色名称不能为空')
  await prisma.role.update({
    where: { id: payload.id },
    data: { name: payload.name.trim(), desc: payload.desc.trim() },
  })
  return getRoles()
}

/** 删除角色：内置角色不可删；仍有用户引用时拒绝删除 */
export async function deleteRole(id: string): Promise<SysRole[]> {
  const row = await prisma.role.findUnique({ where: { id } })
  if (!row) throw new BizError('角色不存在')
  if (row.builtin) throw new BizError('内置角色不可删除')
  const used = await prisma.user.count({ where: { roleId: id } })
  if (used) throw new BizError(`仍有 ${used} 个用户使用该角色，请先调整用户角色`)
  await prisma.role.delete({ where: { id } })
  return getRoles()
}

// ---------- 用户 ----------

export async function getUsers(): Promise<SysUser[]> {
  const rows = await prisma.user.findMany({ orderBy: { sortOrder: 'asc' } })
  return rows.map(toUser)
}

/** 读取当前登录用户视图（带角色名），当前用户 id 存 AppState 表 */
export async function getCurrentUser(): Promise<CurrentUserView> {
  const state = await prisma.appState.findUnique({ where: { key: 'currentUserId' } })
  const user = await prisma.user.findUnique({ where: { id: state?.value ?? 'u1' } })
  if (!user) throw new BizError('当前用户不存在')
  const role = await prisma.role.findUnique({ where: { id: user.roleId } })
  return { ...toUser(user), roleName: role!.name }
}

/** 修改用户角色：校验角色存在后落库 */
export async function changeUserRole(payload: UserRolePayload): Promise<SysUser[]> {
  const role = await prisma.role.findUnique({ where: { id: payload.roleId } })
  if (!role) throw new BizError('角色不存在')
  const user = await prisma.user.findUnique({ where: { id: payload.id } })
  if (!user) throw new BizError('用户不存在')

  await prisma.user.update({ where: { id: payload.id }, data: { roleId: payload.roleId } })
  return getUsers()
}

/** 切换当前登录用户：仅允许 active 用户，结果写入 AppState */
export async function switchCurrentUser(id: string): Promise<CurrentUserView> {
  const user = await prisma.user.findUnique({ where: { id } })
  if (!user || user.status !== 'active') throw new BizError('用户不存在或已停用')

  await prisma.appState.upsert({
    where: { key: 'currentUserId' },
    create: { key: 'currentUserId', value: id },
    update: { value: id },
  })
  return getCurrentUser()
}

/** 重置权限：角色/用户恢复默认，当前用户回到 u1 */
export async function resetAccess(): Promise<{
  roles: SysRole[]; users: SysUser[]; current: CurrentUserView
}> {
  for (const role of defaultRoleRows) {
    await prisma.role.upsert({
      where: { id: role.id },
      create: role,
      update: { name: role.name, desc: role.desc, menuKeys: role.menuKeys, builtin: role.builtin, sortOrder: role.sortOrder },
    })
  }
  for (const user of defaultUserRows) {
    await prisma.user.upsert({
      where: { id: user.id },
      create: user,
      update: { name: user.name, account: user.account, roleId: user.roleId, status: user.status, sortOrder: user.sortOrder },
    })
  }
  await prisma.appState.upsert({
    where: { key: 'currentUserId' },
    create: { key: 'currentUserId', value: 'u1' },
    update: { value: 'u1' },
  })
  return { roles: await getRoles(), users: await getUsers(), current: await getCurrentUser() }
}
