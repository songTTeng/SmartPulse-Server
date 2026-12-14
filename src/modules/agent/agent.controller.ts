/**
 * 智能体接口：会话管理 + POST /agent/chat 的 SSE 流式问答。
 * SSE 自行写 text/event-stream 响应，必须 @SkipWrap 跳过统一包装。
 */
import { Body, Controller, Get, Param, Post, Res } from '@nestjs/common'
import type { Response } from 'express'
import { SkipWrap } from '../../common/decorators/skip-wrap.decorator'
import { AgentService } from './agent.service'
import { ChatRequestDto, CreateSessionDto } from './dto/agent.dto'

@Controller('agent')
export class AgentController {
  constructor(private readonly service: AgentService) {}

  @Post('sessions')
  createSession(@Body() payload: CreateSessionDto) {
    return this.service.createSession(payload)
  }

  @Get('sessions')
  listSessions() {
    return this.service.listSessions()
  }

  /** 本月联网额度使用情况，供页面展示剩余免费次数 */
  @Get('quota')
  getQuota() {
    return this.service.getQuotaStatus()
  }

  @Get('sessions/:id/messages')
  getMessages(@Param('id') id: string) {
    return this.service.getSessionMessages(id)
  }

  @Post('sessions/:id/delete')
  deleteSession(@Param('id') id: string) {
    return this.service.deleteSession(id)
  }

  @Post('chat')
  @SkipWrap()
  async chat(@Body() payload: ChatRequestDto, @Res() res: Response): Promise<void> {
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8')
    res.setHeader('Cache-Control', 'no-cache, no-transform')
    res.setHeader('Connection', 'keep-alive')
    res.flushHeaders()

    const write = (event: string, data: unknown) => {
      res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)
    }

    await this.service.chat(payload, write)
    res.end()
  }
}
