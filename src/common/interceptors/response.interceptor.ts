/**
 * 全局响应拦截器：把 controller 返回值统一包成 { code:0, message:'ok', data }。
 * 带 @SkipWrap 的文件接口（导出/下载）自行写响应流，此处原样放行。
 */
import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common'
import { Reflector } from '@nestjs/core'
import { Observable } from 'rxjs'
import { map } from 'rxjs/operators'
import { ok } from '../../types/api-result.interface'
import { SKIP_WRAP } from '../decorators/skip-wrap.decorator'

@Injectable()
export class ResponseInterceptor implements NestInterceptor {
  constructor(private readonly reflector: Reflector) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const skip = this.reflector.get<boolean>(SKIP_WRAP, context.getHandler())
    return next.handle().pipe(map((data) => (skip ? data : ok(data))))
  }
}
