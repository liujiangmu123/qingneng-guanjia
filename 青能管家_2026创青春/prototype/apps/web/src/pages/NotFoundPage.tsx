import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { getRoleInfo } from '../lib/constants'
import { usePageTitle } from '../lib/usePageTitle'
import { useAppState } from '../state/app-state'

function BrokenCircuitArt() {
  return (
    <svg
      className="not-found__art"
      viewBox="0 0 220 80"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M8 40h58"
        stroke="#17231f"
        strokeWidth="2.4"
        strokeDasharray="1 7"
        strokeLinecap="round"
      />
      <rect
        x="66"
        y="26"
        width="34"
        height="28"
        rx="9"
        fill="#b7eb4a"
        stroke="#17231f"
        strokeWidth="2.4"
      />
      <path
        d="M100 34h9M100 46h9"
        stroke="#17231f"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="m112 22-5 9h10l-5 9"
        stroke="#f2705c"
        strokeWidth="2.2"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M120 34h-9M120 46h-9"
        stroke="#17231f"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <rect
        x="120"
        y="26"
        width="34"
        height="28"
        rx="9"
        fill="#fffdf7"
        stroke="#17231f"
        strokeWidth="2.4"
      />
      <path
        d="M154 40h58"
        stroke="#17231f"
        strokeWidth="2.4"
        strokeDasharray="1 7"
        strokeLinecap="round"
      />
    </svg>
  )
}

export default function NotFoundPage() {
  const { role } = useAppState()
  const roleInfo = getRoleInfo(role)
  usePageTitle('页面未找到')

  return (
    <div className="not-found shell page">
      <span>404 / PAGE NOT FOUND</span>
      <h1>这条能源线路还没接通。</h1>
      <p>你访问的页面不存在。放心，演示状态都还在——一切仍是原型仿真。</p>
      <BrokenCircuitArt />
      <div className="not-found__actions">
        <Link className="button button--primary" to="/">
          返回首页 <ArrowRight size={16} aria-hidden="true" />
        </Link>
        {roleInfo && (
          <Link className="button button--secondary" to={roleInfo.home}>
            回到{roleInfo.label}主页
          </Link>
        )}
      </div>
    </div>
  )
}
