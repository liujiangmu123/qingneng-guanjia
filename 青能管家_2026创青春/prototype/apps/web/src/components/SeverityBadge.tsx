import type { AnomalyEvent } from '../data'

export function SeverityBadge({ value }: { value: AnomalyEvent['severity'] }) {
  return <span className={`event-severity event-severity--${value}`}>{value}</span>
}
