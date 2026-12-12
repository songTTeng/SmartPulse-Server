/**
 * 系统配置仓库：参数配置、数据字典、通知设置三类基础数据的增删改查。
 */
import { BizError } from '../common/filters/all-exception.filter'
import { prisma } from '../database/prisma.client'
import type {
  SysParam, ParamPayload, ParamGroup,
  DictItem, DictPayload, DictUpdatePayload,
  NoticeSetting, NoticePayload, NoticeUpdatePayload,
} from '../types/business.types'

const now = () => new Date().toLocaleString('zh-CN', { hour12: false }).replace(/\//g, '-')

// ---------- 参数配置 ----------

export async function getParams(group?: string): Promise<SysParam[]> {
  const rows = await prisma.sysParam.findMany({
    where: group ? { group } : undefined,
    orderBy: [{ group: 'asc' }, { key: 'asc' }],
  })
  return rows.map((row) => ({
    key: row.key, name: row.name, group: row.group as ParamGroup,
    value: row.value, valueType: row.valueType as SysParam['valueType'],
    description: row.description, updatedAt: row.updatedAt,
  }))
}

export async function saveParam(payload: ParamPayload): Promise<SysParam[]> {
  const key = payload.key.trim()
  if (!key || !payload.name.trim()) throw new BizError('参数键和名称不能为空')
  if (payload.valueType === 'number' && Number.isNaN(Number(payload.value))) {
    throw new BizError('数值型参数的值必须是数字')
  }
  if (payload.valueType === 'boolean' && !['true', 'false'].includes(payload.value)) {
    throw new BizError('布尔型参数的值只能是 true 或 false')
  }
  await prisma.sysParam.upsert({
    where: { key },
    create: { ...payload, key, updatedAt: now() },
    update: { ...payload, updatedAt: now() },
  })
  return getParams()
}

/** 删除参数：不提供批量删除，按 key 单个删 */
export async function deleteParam(key: string): Promise<SysParam[]> {
  await prisma.sysParam.delete({ where: { key } })
  return getParams()
}

// ---------- 数据字典 ----------

export async function getDicts(type?: string): Promise<DictItem[]> {
  const rows = await prisma.dictItem.findMany({
    where: type ? { type } : undefined,
    orderBy: [{ type: 'asc' }, { sortOrder: 'asc' }, { id: 'asc' }],
  })
  return rows.map((row) => ({
    id: row.id, type: row.type, label: row.label, value: row.value,
    sortOrder: row.sortOrder, enabled: row.enabled, remark: row.remark,
  }))
}

export async function createDict(payload: DictPayload): Promise<DictItem[]> {
  if (!payload.type.trim() || !payload.label.trim() || !payload.value.trim()) {
    throw new BizError('字典类型、名称、值不能为空')
  }
  const existing = await prisma.dictItem.findUnique({
    where: { type_value: { type: payload.type, value: payload.value } },
    select: { id: true },
  })
  if (existing) throw new BizError(`字典值 ${payload.value} 在该类型下已存在`)
  await prisma.dictItem.create({ data: payload })
  return getDicts()
}

export async function updateDict(payload: DictUpdatePayload): Promise<DictItem[]> {
  const current = await prisma.dictItem.findUnique({ where: { id: payload.id }, select: { id: true } })
  if (!current) throw new BizError('字典项不存在')
  const { id, ...data } = payload
  await prisma.dictItem.update({ where: { id }, data })
  return getDicts()
}

export async function deleteDict(id: number): Promise<DictItem[]> {
  await prisma.dictItem.delete({ where: { id } })
  return getDicts()
}

// ---------- 通知设置 ----------

export async function getNotices(): Promise<NoticeSetting[]> {
  const rows = await prisma.noticeSetting.findMany({ orderBy: { id: 'asc' } })
  return rows.map((row) => ({
    id: row.id, event: row.event, channel: row.channel, enabled: row.enabled,
    receivers: row.receivers, template: row.template, updatedAt: row.updatedAt,
  }))
}

/** 编号按已有数量递增 */
async function nextNoticeId(): Promise<string> {
  let index = (await prisma.noticeSetting.count()) + 1
  while (await prisma.noticeSetting.findUnique({ where: { id: `NS-${pad4(index)}` }, select: { id: true } })) {
    index++
  }
  return `NS-${pad4(index)}`
}
const pad4 = (n: number) => String(n).padStart(4, '0')

export async function createNotice(payload: NoticePayload): Promise<NoticeSetting[]> {
  if (!payload.event.trim() || !payload.channel.trim()) throw new BizError('通知事件和渠道不能为空')
  const existing = await prisma.noticeSetting.findUnique({
    where: { event_channel: { event: payload.event, channel: payload.channel } },
    select: { id: true },
  })
  if (existing) throw new BizError('该事件渠道已配置')
  await prisma.noticeSetting.create({ data: { ...payload, id: await nextNoticeId(), updatedAt: now() } })
  return getNotices()
}

export async function updateNotice(payload: NoticeUpdatePayload): Promise<NoticeSetting[]> {
  const current = await prisma.noticeSetting.findUnique({ where: { id: payload.id }, select: { id: true } })
  if (!current) throw new BizError('通知配置不存在')
  const { id, ...data } = payload
  await prisma.noticeSetting.update({ where: { id }, data: { ...data, updatedAt: now() } })
  return getNotices()
}

export async function deleteNotice(id: string): Promise<NoticeSetting[]> {
  await prisma.noticeSetting.delete({ where: { id } })
  return getNotices()
}
