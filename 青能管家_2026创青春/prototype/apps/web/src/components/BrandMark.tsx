import { Zap } from 'lucide-react'

export function BrandMark() {
  return (
    <span className="brand-mark" aria-hidden="true">
      <span className="brand-mark__dot" />
      <Zap size={17} strokeWidth={2.4} />
    </span>
  )
}
