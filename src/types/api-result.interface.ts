/** 与前端 src/api/types.ts 的 ApiResult<T> 保持一致 */
export interface ApiResult<T> {
  code: number
  message: string
  data: T
}

export const ok = <T>(data: T): ApiResult<T> => ({ code: 0, message: 'ok', data })
