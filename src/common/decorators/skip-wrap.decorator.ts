import { SetMetadata } from '@nestjs/common'

export const SKIP_WRAP = 'SKIP_WRAP'

/** 标记接口自行写响应（文件下载），跳过统一响应包装 */
export const SkipWrap = () => SetMetadata(SKIP_WRAP, true)
