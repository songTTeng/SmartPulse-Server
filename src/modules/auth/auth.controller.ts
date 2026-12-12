import { Body, Controller, Post } from '@nestjs/common'
import { BizError } from '../../common/filters/all-exception.filter'
import { LoginDto } from './dto/login.dto'

@Controller('auth')
export class AuthController {
  @Post('login')
  login(@Body() payload: LoginDto) {
    if (!payload.username.trim() || payload.password !== '123456') {
      throw new BizError('账号或密码错误')
    }
    return { token: `${payload.username.trim()}-${Date.now()}`, username: payload.username.trim() }
  }
}
