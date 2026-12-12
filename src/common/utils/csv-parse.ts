/**
 * CSV 解析：把上传的工单 CSV 文本解析为对象数组。
 * 支持 UTF-8 BOM、带引号字段、引号内的转义双引号（""）。
 * 这里只做"够用"的解析，不引入第三方库，避免为简单场景增加依赖。
 */

/**
 * 按行解析 CSV 文本。
 * 逐字符扫描，处理引号包裹的逗号与换行，返回二维字符串数组。
 */
export function parseCsv(text: string): string[][] {
  // 去掉开头的 UTF-8 BOM，避免第一列列名带不可见字符
  const src = text.replace(/^\uFEFF/, '')
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let inQuotes = false

  for (let i = 0; i < src.length; i++) {
    const ch = src[i]
    if (inQuotes) {
      if (ch === '"') {
        // CSV 里 "" 表示一个字面双引号
        if (src[i + 1] === '"') { field += '"'; i++ } else inQuotes = false
      } else {
        field += ch
      }
      continue
    }
    if (ch === '"') { inQuotes = true; continue }
    if (ch === ',') { row.push(field); field = ''; continue }
    if (ch === '\n') {
      row.push(field)
      rows.push(row)
      row = []
      field = ''
      continue
    }
    if (ch === '\r') continue // 统一按 \n 分行，忽略 \r
    field += ch
  }
  // 收尾：文件末行可能没有换行符
  if (field.length || row.length) { row.push(field); rows.push(row) }
  // 过滤完全空行
  return rows.filter((r) => r.some((cell) => cell.trim() !== ''))
}
