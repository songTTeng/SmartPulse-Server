import { Body, Controller, Post } from '@nestjs/common'
import { BizError } from '../../common/filters/all-exception.filter'
import { LoginDto } from './dto/login.dto'

@Controller('auth')
export class AuthController {
  @Post('login')
  login(@Body() payload: LoginDto) {
    const username = payload.username.trim()
    if (!username || payload.password !== '123456') throw new BizError('账号或密码错误')
    return { token: `${username}-${Date.now()}`, username }
  }
}
