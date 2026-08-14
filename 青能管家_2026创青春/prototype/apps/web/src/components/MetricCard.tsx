import type { ReactNode } from 'react'

export function MetricCard({
  label,
  value,
  unit,
  icon,
  detail,
  tone,
}: {
  label: string
  value: ReactNode
  unit?: string
  icon: ReactNode
  detail: ReactNode
  tone?: 'coral' | 'green'
}) {
  return (
    <article className={`metric-card ${tone ? `metric-card--${tone}` : ''}`}>
      <div className="metric-card__top">
        <span>{label}</span>
        <i>{icon}</i>
      </div>
      <strong>
        {value}
        {unit && <small>{unit}</small>}
      </strong>
      <div className="metric-card__detail">{detail}</div>
    </article>
  )
}
