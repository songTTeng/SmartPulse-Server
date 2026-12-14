/**
 * 智能体编排：两轮模型调用（工具决策 + 流式回答），会话与消息落库。
 * 通过 emit 回调向 controller 推送 SSE 事件，不直接依赖 Response 对象。
 */
import { Injectable } from '@nestjs/common'
import OpenAI from 'openai'
import { prisma } from '../../database/prisma.client'
import { BizError } from '../../common/filters/all-exception.filter'
import { agentConfig, agentQuotaConfig, SYSTEM_PROMPT, WEB_SEARCH_INSTRUCTIONS, OFFLINE_INSTRUCTIONS } from './agent.config'
import { executeTool, toolDefinitions } from './tools/agent.tools'
import type { ChatRequestDto, CreateSessionDto } from './dto/agent.dto'

type ChatMessage = OpenAI.Chat.Completions.ChatCompletionMessageParam
export type Emit = (event: string, data: unknown) => void

/** 上下文最多带最近 10 轮，防止 token 无限膨胀 */
const HISTORY_LIMIT = 10

/** 工具名 → 展示标签，与工具注册表一一对应 */
const TOOL_LABELS: Record<string, string> = {
  query_work_orders: '工单数据',
  query_devices: '设备台账',
  query_device_monitor: '运行监控',
  query_energy: '能耗数据',
  query_quality: '质检记录',
  query_production_overview: '产线总览',
}

@Injectable()
export class AgentService {
  // OpenAI 构造函数会校验 key，缺 key 时不能实例化，否则拖垮整个后端；改为首次调用时惰性创建
  private clientInstance: OpenAI | null = null

  private getClient(): OpenAI {
    if (!this.clientInstance) {
      this.clientInstance = new OpenAI({
        apiKey: agentConfig.apiKey,
        baseURL: agentConfig.baseURL,
      })
    }
    return this.clientInstance
  }

  /** 新建会话 */
  async createSession(payload: CreateSessionDto) {
    return prisma.chatSession.create({
      data: { title: payload.title || '新对话' },
    })
  }

  /** 会话列表（含消息数），按最近更新排序 */
  async listSessions() {
    const sessions = await prisma.chatSession.findMany({
      orderBy: { updatedAt: 'desc' },
      include: { _count: { select: { messages: true } } },
    })
    return sessions.map((s) => ({
      id: s.id, title: s.title, createdAt: s.createdAt,
      updatedAt: s.updatedAt, messageCount: s._count.messages,
    }))
  }

  /** 单个会话的全部消息，按时间正序 */
  async getSessionMessages(sessionId: string) {
    return prisma.chatMessage.findMany({
      where: { sessionId }, orderBy: { createdAt: 'asc' },
    })
  }

  /** 删除会话（onDelete: Cascade 自动删除消息） */
  async deleteSession(sessionId: string) {
    await prisma.chatSession.delete({ where: { id: sessionId } })
    return { id: sessionId }
  }

  /**
   * 一轮问答：落库用户消息 → 模型决策工具 → 执行工具 → 流式生成 → 落库助手消息。
   * 全程通过 emit 推送事件；异常也转成 error 事件，因 SSE 流已开启无法再走 HTTP 错误。
   */
  async chat(payload: ChatRequestDto, emit: Emit): Promise<void> {
    if (!agentConfig.apiKey) {
      emit('error', { message: '服务端未配置 ARK_API_KEY，请在 .env 中补充火山方舟 API Key' })
      emit('done', { sessionId: payload.sessionId || '' })
      return
    }

    const sessionId = await this.resolveSession(payload)
    const history = await this.loadHistory(sessionId)

    await prisma.chatMessage.create({
      data: { sessionId, role: 'user', content: payload.question },
    })

    const messages: ChatMessage[] = [
      { role: 'system', content: SYSTEM_PROMPT },
      ...history,
      { role: 'user', content: payload.question },
    ]

    try {
      // 第 1 轮：非流式，让模型决定调用哪个工具
      emit('status', { message: '正在理解问题…' })
      const decision = await this.getClient().chat.completions.create({
        model: agentConfig.model,
        messages,
        tools: [...toolDefinitions] as never,
        tool_choice: 'auto',
      })
      const assistantMsg = decision.choices[0]?.message

      // SDK 把 tool_calls 定义为 function/custom 联合类型；本项目只用 function 工具
      const calls = (assistantMsg?.tool_calls ?? []).filter(
        (call): call is OpenAI.Chat.Completions.ChatCompletionMessageFunctionToolCall => 'function' in call,
      )

      // 累计本轮所有模型调用的 token，用于展示消耗占比
      let turnTokens = decision.usage?.total_tokens ?? 0
      let answer = ''
      if (calls.length) {
        // 有工具调用：保留决策消息作上下文，取数后进入第 2 轮流式生成
        messages.push(assistantMsg as ChatMessage)
        for (const call of calls) {
          const name = call.function.name
          const args = JSON.parse(call.function.arguments || '{}') as Record<string, string | undefined>
          emit('status', { message: `正在查询：${TOOL_LABELS[name] || name}…`, tool: name })
          const result = await executeTool(name, args)
          messages.push({ role: 'tool', tool_call_id: call.id, content: result })
          await prisma.chatMessage.create({
            data: { sessionId, role: 'tool', content: result, toolName: name },
          })
        }

        emit('status', { message: '正在生成回答…' })
        const result = await this.streamChatCompletion(messages, emit)
        answer = result.answer
        turnTokens += result.tokens
      } else {
        // 无业务工具命中：外部问题，走联网搜索（额度耗尽时自动降级为模型知识回答）
        const webResult = await this.answerWithWebSearch(payload.question, history, emit)
        answer = webResult.answer
        turnTokens += webResult.tokens
      }

      // 本轮 token 一次落库
      if (turnTokens) await this.incrementMonth('usedTokens', turnTokens)

      await prisma.chatMessage.create({
        data: { sessionId, role: 'assistant', content: answer },
      })
      await prisma.chatSession.update({
        where: { id: sessionId }, data: { updatedAt: new Date() },
      })
      emit('done', { sessionId })
    } catch (err) {
      // 火山方舟 SDK 错误对象可能含请求头，只取 message 返回
      const message = err instanceof Error ? err.message : '模型调用失败'
      emit('error', { message })
      emit('done', { sessionId })
    }
  }

  /** 无 sessionId 则新建；有则校验存在 */
  private async resolveSession(payload: ChatRequestDto): Promise<string> {
    if (!payload.sessionId) {
      const session = await this.createSession({
        title: payload.question.slice(0, 20) || '新对话',
      })
      return session.id
    }
    const exists = await prisma.chatSession.findUnique({
      where: { id: payload.sessionId }, select: { id: true },
    })
    if (!exists) throw new BizError('会话不存在')
    return payload.sessionId
  }

  /** 读取最近若干条 user/assistant 消息作为上下文，tool 消息不回灌避免膨胀 */
  private async loadHistory(sessionId: string): Promise<ChatMessage[]> {
    const rows = await prisma.chatMessage.findMany({
      where: { sessionId, role: { in: ['user', 'assistant'] } },
      orderBy: { createdAt: 'asc' },
    })
    return rows.slice(-HISTORY_LIMIT).map((m) => ({
      role: m.role as 'user' | 'assistant', content: m.content,
    }))
  }

  /**
   * 外部问题：先检查本月联网额度。
   * 未达阈值 → Responses API + 联网插件作答，并按实际搜索次数累计用量；
   * 达阈值 → 发 quota_warning 事件，降级为不带工具的模型知识回答，不再产生联网费用。
   */
  private async answerWithWebSearch(
    question: string, history: ChatMessage[], emit: Emit,
  ): Promise<{ answer: string; tokens: number }> {
    const used = await this.getMonthUsage()
    if (used >= agentQuotaConfig.threshold) {
      emit('quota_warning', {
        message: `本月联网搜索免费额度已用 ${used}/${agentQuotaConfig.monthlyFree} 次（达 95%），本次已停止联网，改用模型知识回答，信息可能不是最新的。`,
        used,
        quota: agentQuotaConfig.monthlyFree,
      })
      emit('status', { message: '正在生成回答（未联网）…' })
      return this.answerOffline(question, history, emit)
    }

    emit('status', { message: '正在联网搜索…' })
    const input = [
      ...history.map((m) => ({
        role: m.role as 'user' | 'assistant',
        content: [{ type: 'input_text' as const, text: m.content as string }],
      })),
      { role: 'user' as const, content: [{ type: 'input_text' as const, text: question }] },
    ]

    const stream = await this.getClient().responses.create({
      model: agentConfig.model,
      instructions: WEB_SEARCH_INSTRUCTIONS,
      tools: [{ type: 'web_search', max_keyword: 2 } as never],
      input,
      stream: true,
    })

    let answer = ''
    let tokens = 0
    let searchCount = 0
    for await (const event of stream) {
      if (event.type === 'response.output_text.delta') {
        answer += event.delta
        emit('token', { text: event.delta })
      }
      if (event.type === 'response.completed') {
        const usage = event.response?.usage
        tokens = usage?.total_tokens ?? 0
        // tool_usage.web_search 是方舟上报的实际联网次数，比数事件更贴近计费口径
        searchCount = (usage as { tool_usage?: { web_search?: number } } | undefined)?.tool_usage?.web_search ?? 0
      }
    }
    if (searchCount) await this.incrementMonth('used', searchCount)
    return { answer, tokens }
  }

  /** 额度耗尽后的降级回答：复用 chat completion 流式，但不带任何工具 */
  private async answerOffline(
    question: string, history: ChatMessage[], emit: Emit,
  ): Promise<{ answer: string; tokens: number }> {
    return this.streamChatCompletion([
      { role: 'system', content: OFFLINE_INSTRUCTIONS },
      ...history,
      { role: 'user', content: question },
    ], emit)
  }

  /** chat completion 流式生成：逐字推送 token，并从末块取本轮 token 用量 */
  private async streamChatCompletion(
    messages: ChatMessage[], emit: Emit,
  ): Promise<{ answer: string; tokens: number }> {
    const stream = await this.getClient().chat.completions.create({
      model: agentConfig.model,
      messages,
      stream: true,
      stream_options: { include_usage: true },
    })
    let answer = ''
    let tokens = 0
    for await (const chunk of stream) {
      const text = chunk.choices[0]?.delta?.content
      if (text) {
        answer += text
        emit('token', { text })
      }
      if (chunk.usage) tokens = chunk.usage.total_tokens
    }
    return { answer, tokens }
  }

  /** 当前月份 YYYY-MM */
  private currentMonth(): string {
    const d = new Date()
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
  }

  /** 读取本月已用联网次数，无记录返回 0 */
  private async getMonthUsage(): Promise<number> {
    const row = await prisma.agentQuotaUsage.findUnique({ where: { month: this.currentMonth() } })
    return row?.used ?? 0
  }

  /** 累计本月用量（upsert，跨月自然生成新行）；field 决定累计次数还是 token */
  private async incrementMonth(field: 'used' | 'usedTokens', delta: number): Promise<void> {
    const month = this.currentMonth()
    await prisma.agentQuotaUsage.upsert({
      where: { month },
      create: { month, [field]: delta },
      update: { [field]: { increment: delta } },
    })
  }

  /**
   * 供前端展示：联网次数 + token 用量。
   * token 按「累计总量 / 免费总额」给出占比；剩余占比用 100 减去已用，避免浮点毛刺。
   */
  async getQuotaStatus() {
    const month = this.currentMonth()
    // 联网次数按月重置（每月 2w 免费），只看本月；token 是赠送总额，跨月累计
    const [row, tokenAgg] = await Promise.all([
      prisma.agentQuotaUsage.findUnique({ where: { month } }),
      prisma.agentQuotaUsage.aggregate({ _sum: { usedTokens: true } }),
    ])
    const used = row?.used ?? 0
    const usedTokens = tokenAgg._sum.usedTokens ?? 0
    const tokensRemainRatio = Math.max(0, 100 - usedTokens / agentQuotaConfig.freeTokens * 100)
    return {
      used,
      quota: agentQuotaConfig.monthlyFree,
      threshold: agentQuotaConfig.threshold,
      usedTokens,
      freeTokens: agentQuotaConfig.freeTokens,
      tokensUsedRatio: usedTokens / agentQuotaConfig.freeTokens * 100,
      tokensRemainRatio,
      month,
    }
  }
}
