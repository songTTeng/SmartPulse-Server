/** 波动型 seed 共用的时间标签与序列写法；业务推进逻辑仍留在各模块内。 */
export const pad = (value: number) => String(value).padStart(2, '0')

export const clockLabel = () => new Date().toTimeString().slice(0, 8)

export const clockLabelSec = (timestamp: number) => {
  const d = new Date(timestamp)
  return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
}

/** 序列左移一格，追加新值 */
export const shift = <T>(values: T[], value: T): T[] => [...values.slice(1), value]
