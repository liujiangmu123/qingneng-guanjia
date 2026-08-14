export function formatSigned(value: number): string {
  if (value === 0) return '—'
  return `${value > 0 ? '+' : ''}${value}%`
}

export function formatNumber(value: number): string {
  return Math.round(value).toLocaleString('zh-CN')
}

export function roundTo(value: number, digits = 1): number {
  return Number(value.toFixed(digits))
}

export function roundPercent(value: number): number {
  return Number(value.toFixed(1))
}
