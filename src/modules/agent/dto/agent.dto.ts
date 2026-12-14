import { IsOptional, IsString, MaxLength } from 'class-validator'

/** POST /agent/chat 请求体；首次对话不传 sessionId，由后端创建并在 done 事件回传 */
export class ChatRequestDto {
  @IsOptional()
  @IsString()
  sessionId?: string

  @IsString()
  @MaxLength(2000)
  question: string
}

/** POST /agent/sessions 请求体 */
export class CreateSessionDto {
  @IsOptional()
  @IsString()
  title?: string
}
