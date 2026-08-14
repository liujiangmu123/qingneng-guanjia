import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, ArrowRightLeft, LockKeyhole } from 'lucide-react'
import { getRoleInfo, ROLES, type RoleId } from '../lib/constants'
import { useAppState } from '../state/app-state'
import { useToast } from '../state/toast'

function AccessNotice({ allow }: { allow: RoleId[] }) {
  const { role, setRole } = useAppState()
  const { showToast } = useToast()
  const current = getRoleInfo(role)
  const targets = ROLES.filter((item) => allow.includes(item.id))

  return (
    <div className="access-notice shell page">
      <div className="access-notice__card">
        <span className="access-notice__icon">
          <LockKeyhole size={22} aria-hidden="true" />
        </span>
        <p className="access-notice__kicker">权限不够</p>
        <h1>这页只给{targets.map((item) => item.label).join('、')}看</h1>
        <p>
          学生看本寝，宿管和后勤看楼栋。你现在的身份是
          {current?.label ?? '还没选'}，进不去这一页。
        </p>
        <div className="access-notice__actions">
          {targets.map((target, index) => (
            <button
              key={target.id}
              type="button"
              className={index === 0 ? 'button button--primary' : 'button button--ink'}
              onClick={() => {
                setRole(target.id)
                showToast({
                  title: `已切换为${target.label}`,
                  description: target.scope,
                  tone: 'info',
                })
              }}
            >
              <ArrowRightLeft size={16} aria-hidden="true" />
              切换为{target.label}
            </button>
          ))}
          {current && (
            <Link className="button button--secondary" to={current.home}>
              返回{current.label}主页
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          )}
        </div>
        <p className="access-notice__note">换个身份就能进来，本寝数据不会被别人看见。</p>
      </div>
    </div>
  )
}

export function RequireRole({
  allow,
  children,
}: {
  allow: RoleId[]
  children: ReactNode
}) {
  const { role } = useAppState()
  if (role && allow.includes(role)) return <>{children}</>
  return <AccessNotice allow={allow} />
}
