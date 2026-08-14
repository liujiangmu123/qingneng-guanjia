import { useState } from 'react'
import type { ReactNode } from 'react'
import { Minus } from 'lucide-react'

type AccordionItemProps = {
  title: string
  eyebrow: string
  children: ReactNode
  defaultOpen?: boolean
}

export function AccordionItem({
  title,
  eyebrow,
  children,
  defaultOpen = false,
}: AccordionItemProps) {
  const [isOpen, setIsOpen] = useState(defaultOpen)
  return (
    <article className={`accordion-item ${isOpen ? 'is-open' : ''}`}>
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((current) => !current)}
      >
        <span>
          <small>{eyebrow}</small>
          <strong>{title}</strong>
        </span>
        <span className="accordion-icon">
          {isOpen ? <Minus size={18} /> : <span aria-hidden="true">＋</span>}
        </span>
      </button>
      {isOpen && <div className="accordion-content">{children}</div>}
    </article>
  )
}
