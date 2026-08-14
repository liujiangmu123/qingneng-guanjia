import { AnimatedNumber } from './AnimatedNumber'

export function EnergyGauge({
  value,
  target,
}: {
  value: number
  target: number
}) {
  const percentage = Math.min(100, Math.round((value / Math.max(target, 0.01)) * 100))
  const circumference = 2 * Math.PI * 72
  const dash = (percentage / 100) * circumference
  return (
    <div className="energy-gauge">
      <svg viewBox="0 0 176 176" role="img" aria-label={`今日用电相对自身基线 ${percentage}%`}>
        <circle className="energy-gauge__track" cx="88" cy="88" r="72" />
        <circle
          className="energy-gauge__value"
          cx="88"
          cy="88"
          r="72"
          strokeDasharray={`${dash} ${circumference}`}
        />
      </svg>
      <div className="energy-gauge__content">
        <span>今日用电</span>
        <strong>
          <AnimatedNumber value={value} decimals={2} />
        </strong>
        <small>kWh</small>
      </div>
      <span className="energy-gauge__target">自身基线 {target.toFixed(2)} kWh</span>
    </div>
  )
}
