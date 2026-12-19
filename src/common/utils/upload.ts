/**
 * 上传目录与类型白名单：控制器落盘、main.ts 静态服务共用同一份配置。
 * 目录按项目根目录下的 uploads/ 组织，重启不丢，已由 .gitignore 忽略（保留 .gitkeep）。
 */
import { resolve } from 'node:path'

/** 上传文件落盘的绝对路径 */
export const UPLOAD_DIR = resolve(process.cwd(), 'uploads')

/** 单文件大小上限：20MB */
export const UPLOAD_MAX_SIZE = 20 * 1024 * 1024

/**
 * 允许的扩展名与 MIME。图片 + 常见文档，按扩展名做主白名单，
 * MIME 仅用于前端展示，真正类型以扩展名校验为准（避免伪造 Content-Type）。
 */
export const ALLOWED_EXT: Record<string, string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.pdf': 'application/pdf',
  '.csv': 'text/csv',
  '.txt': 'text/plain',
  '.doc': 'application/msword',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.xls': 'application/vnd.ms-excel',
  '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  '.zip': 'application/zip',
}
