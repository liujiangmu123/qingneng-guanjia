import type { ReactNode } from 'react'

type EmptyStateArt = 'bell' | 'search' | 'leaf'

function BellArt() {
  return (
    <svg viewBox="0 0 140 120" aria-hidden="true" focusable="false">
      <ellipse cx="70" cy="104" rx="34" ry="6" fill="#e7e0d1" />
      <circle cx="70" cy="56" r="40" fill="#eef3da" />
      <path
        d="M70 26c-13.8 0-23 10.4-23 24v13.5L40.5 74h59L93 63.5V50c0-13.6-9.2-24-23-24z"
        fill="#fffdf7"
        stroke="#17231f"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <path
        d="M62 80a8 8 0 0 0 16 0"
        fill="none"
        stroke="#17231f"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <circle cx="97" cy="31" r="10" fill="#b7eb4a" stroke="#17231f" strokeWidth="2" />
      <path
        d="m93 31 2.8 2.8 5-5.6"
        fill="none"
        stroke="#17231f"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M34 34c3-1.2 5.2-3.4 6.2-6.4M28 46c2.2-.6 4.2-2 5.4-4"
        stroke="#b9c290"
        strokeWidth="2"
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  )
}

function SearchArt() {
  return (
    <svg viewBox="0 0 140 120" aria-hidden="true" focusable="false">
      <ellipse cx="70" cy="104" rx="34" ry="6" fill="#e7e0d1" />
      <circle cx="66" cy="54" r="40" fill="#f0ead9" />
      <circle
        cx="62"
        cy="50"
        r="23"
        fill="#fffdf7"
        stroke="#17231f"
        strokeWidth="2.4"
      />
      <path
        d="M52 54c3.4-6.4 8.4-6.4 10.6 0s7.2 6.4 10.4 0"
        fill="none"
        stroke="#c3cba2"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M79 67 94 82"
        stroke="#17231f"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <circle cx="99" cy="30" r="6" fill="#f2705c" opacity="0.9" />
      <path
        d="M30 70c2.4-.4 4.6-1.8 6-3.8"
        stroke="#b9c290"
        strokeWidth="2"
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  )
}

function LeafArt() {
  return (
    <svg viewBox="0 0 140 120" aria-hidden="true" focusable="false">
      <ellipse cx="70" cy="104" rx="34" ry="6" fill="#e7e0d1" />
      <circle cx="70" cy="56" r="40" fill="#e9f2d2" />
      <path
        d="M70 96V58"
        stroke="#2b6c55"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <path
        d="M70 64c0-18-14-26-28-24 2 16 12 26 28 24z"
        fill="#b7eb4a"
        stroke="#17231f"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <path
        d="M70 72c0-14 11-21 24-19-2 13-10 21-24 19z"
        fill="#dff0b2"
        stroke="#17231f"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <circle cx="100" cy="32" r="9" fill="#fffdf7" stroke="#17231f" strokeWidth="2" />
      <path
        d="m96.4 32 2.7 2.7 4.7-5.4"
        stroke="#6d961b"
        strokeWidth="2.2"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

const artMap: Record<EmptyStateArt, () => ReactNode> = {
  bell: BellArt,
  search: SearchArt,
  leaf: LeafArt,
}

export function EmptyState({
  art,
  title,
  description,
  action,
}: {
  art: EmptyStateArt
  title: string
  description?: string
  action?: ReactNode
}) {
  const Art = artMap[art]
  return (
    <div className="empty-state">
      <span className="empty-state__art">
        <Art />
      </span>
      <strong>{title}</strong>
      {description && <p>{description}</p>}
      {action && <div className="empty-state__action">{action}</div>}
    </div>
  )
}
