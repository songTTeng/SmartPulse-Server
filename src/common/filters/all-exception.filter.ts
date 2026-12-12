/**
 * 全局异常过滤器：所有异常统一转成前端约定的 { code, message, data }。
 * 业务异常 HTTP 仍为 200（前端按 code≠0 处理），未捕获异常归为 code=1。
 */
import {
  ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus, Logger,
} from '@nestjs/common'
import type { Response } from 'express'

export class BizError extends Error {
  constructor(message: string, readonly code = 1) {
    super(message)
    this.name = 'BizError'
  }
}

@Catch()
export class AllExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionFilter.name)

  catch(exception: unknown, host: ArgumentsHost): void {
    const res = host.switchToHttp().getResponse<Response>()

    let status = HttpStatus.OK
    let code = 1
    let message = '请求失败'

    if (exception instanceof BizError) {
      message = exception.message
      code = exception.code
    } else if (exception instanceof HttpException) {
      status = exception.getStatus()
      code = status === HttpStatus.UNAUTHORIZED ? 401 : status
      const body = exception.getResponse()
      message = typeof body === 'string' ? body : ((body as { message?: string }).message ?? exception.message)
      if (Array.isArray(message)) message = (message as string[]).join('; ')
    } else {
      this.logger.error(exception instanceof Error ? exception.stack : String(exception))
      message = exception instanceof Error ? exception.message : '请求失败'
    }

    res.status(status).json({ code, message, data: null })
  }
}
