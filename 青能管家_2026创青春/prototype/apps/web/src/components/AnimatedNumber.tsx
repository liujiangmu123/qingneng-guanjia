import { useEffect, useRef, useState } from 'react'
import { useAppState } from '../state/app-state'

type AnimatedNumberProps = {
  value: number
  decimals?: number
  duration?: number
  format?: (value: number) => string
}

export function AnimatedNumber({
  value,
  decimals = 0,
  duration = 750,
  format,
}: AnimatedNumberProps) {
  const { reducedMotion } = useAppState()
  const [display, setDisplay] = useState(value)
  const previous = useRef(value)

  useEffect(() => {
    const from = previous.current
    previous.current = value
    if (reducedMotion || from === value) {
      setDisplay(value)
      return
    }
    let frame = 0
    const start = performance.now()
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration)
      const eased = 1 - Math.pow(1 - progress, 3)
      setDisplay(from + (value - from) * eased)
      if (progress < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [value, duration, reducedMotion])

  const text = format ? format(display) : display.toFixed(decimals)
  return <span className="tnum">{text}</span>
}
