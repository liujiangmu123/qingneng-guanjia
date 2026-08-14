import { BrandMark } from './BrandMark'

export function RouteSkeleton() {
  return (
    <div className="route-skeleton" role="status" aria-label="页面加载中">
      <div className="shell">
        <div className="route-skeleton__brand">
          <BrandMark />
          <span>青能管家 · 正在载入</span>
        </div>
        <div className="skeleton-line skeleton-line--kicker" />
        <div className="skeleton-line skeleton-line--title" />
        <div className="skeleton-line skeleton-line--sub" />
        <div className="route-skeleton__cards">
          {[0, 1, 2, 3].map((index) => (
            <div key={index} className="skeleton-card">
              <div className="skeleton-line skeleton-line--sm" />
              <div className="skeleton-line skeleton-line--lg" />
              <div className="skeleton-line skeleton-line--sm" />
            </div>
          ))}
        </div>
        <div className="route-skeleton__panels">
          <div className="skeleton-card skeleton-card--tall" />
          <div className="skeleton-card skeleton-card--tall" />
        </div>
      </div>
      <span className="sr-only">正在载入页面…</span>
    </div>
  )
}
