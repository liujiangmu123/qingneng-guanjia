import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react'
import { formatSigned } from '../lib/format'

export function Delta({
  value,
  suffix = '较昨日',
}: {
  value: number
  suffix?: string
}) {
  const isDown = value < 0
  const isFlat = value === 0
  return (
    <span className={`delta ${isDown ? 'is-good' : isFlat ? 'is-flat' : 'is-warn'}`}>
      {isFlat ? (
        <Minus size={14} aria-hidden="true" />
      ) : isDown ? (
        <ArrowDownRight size={14} aria-hidden="true" />
      ) : (
        <ArrowUpRight size={14} aria-hidden="true" />
      )}
      {formatSigned(value)} {suffix}
    </span>
  )
}
