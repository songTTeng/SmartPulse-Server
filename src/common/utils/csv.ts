/** CSV 生成：转义、UTF-8 BOM，与前端 mock 导出格式一致。 */

const csvCell = (value: string | number): string => {
  const s = String(value ?? '')
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

export function toCsv(headers: string[], rows: Array<Array<string | number>>): string {
  return [headers, ...rows].map((row) => row.map(csvCell).join(',')).join('\r\n')
}

/** 加 UTF-8 BOM，Excel 打开中文不乱码 */
export function csvBuffer(csv: string): Buffer {
  return Buffer.concat([Buffer.from('\uFEFF', 'utf8'), Buffer.from(csv, 'utf8')])
}

export const dateStamp = (): string => {
  const d = new Date()
  const pad = (v: number) => String(v).padStart(2, '0')
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`
}

/** 与前端 parseFilename 对齐：filename* UTF-8 优先 */
export function contentDisposition(filename: string): string {
  const encoded = encodeURIComponent(filename)
  return `attachment; filename*=UTF-8''${encoded}; filename="${encoded}"`
}
