/** 入口：CORS、全局响应包装、全局异常过滤、DTO 校验。 */
import { ValidationPipe } from '@nestjs/common'
import { NestFactory, Reflector } from '@nestjs/core'
import { AppModule } from './app.module'
import { AllExceptionFilter } from './common/filters/all-exception.filter'
import { ResponseInterceptor } from './common/interceptors/response.interceptor'

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule)
  // 开发期前端可用 localhost 或 127.0.0.1 打开，两者都放行；部署时由 CORS_ORIGIN 覆盖（逗号分隔多个）
  const corsOrigins = (process.env.CORS_ORIGIN || 'http://localhost:5177')
    .split(',').map((origin) => origin.trim()).filter(Boolean)
  app.enableCors({ origin: corsOrigins, credentials: true })
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }))
  app.useGlobalInterceptors(new ResponseInterceptor(app.get(Reflector)))
  app.useGlobalFilters(new AllExceptionFilter())
  const port = Number(process.env.PORT) || 3000
  await app.listen(port)
  console.log(`SmartPulse-Server listening on http://localhost:${port}`)
}

void bootstrap()
