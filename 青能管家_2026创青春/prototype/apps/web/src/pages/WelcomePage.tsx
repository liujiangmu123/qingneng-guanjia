import { useLocation, useNavigate } from 'react-router-dom'
import { ArrowRight, Building2, ShieldCheck, UserRound } from 'lucide-react'
import { motion } from 'motion/react'
import { BrandMark } from '../components/BrandMark'
import { getRoleInfo, ROLES, type RoleId, type RoleInfo } from '../lib/constants'
import { usePageTitle } from '../lib/usePageTitle'
import { useAppState } from '../state/app-state'
import { useToast } from '../state/toast'

const roleIcons: Record<RoleId, typeof UserRound> = {
  student: UserRound,
  'dorm-manager': ShieldCheck,
  'logistics-admin': Building2,
}

export default function WelcomePage() {
  const { role, setRole, reducedMotion } = useAppState()
  const { showToast } = useToast()
  const navigate = useNavigate()
  const location = useLocation()
  usePageTitle('选择身份')

  const from = (location.state as { from?: string } | null)?.from
  const current = getRoleInfo(role)

  const choose = (target: RoleInfo) => {
    setRole(target.id)
    showToast({
      title: `已进入${target.label}视图`,
      description: target.scope,
      tone: 'success',
    })
    const isDeepLink = from && from !== '/welcome' && from !== '/'
    navigate(isDeepLink ? from : target.home, { replace: true })
  }

  return (
    <div className="welcome-page">
      <div className="welcome-shell">
        <header className="welcome-top">
          <span className="brand brand--static">
            <BrandMark />
            <span>
              <strong>青能管家</strong>
              <small>7号学生宿舍楼北楼</small>
            </span>
          </span>
        </header>

        <motion.div
          className="welcome-intro"
          initial={reducedMotion ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.2, 0.8, 0.2, 1] }}
        >
          <p className="eyebrow">
            <span>宿舍用电</span>
            <i />
          </p>
          <h1>你是谁？</h1>
          <p className="welcome-lead">
            学生看本寝用电，宿管和后勤看整栋楼。各看各的，互不打扰。
          </p>
        </motion.div>

        <div className="welcome-roles">
          {ROLES.map((item, index) => {
            const Icon = roleIcons[item.id]
            const isCurrent = role === item.id
            return (
              <motion.button
                key={item.id}
                type="button"
                className={`welcome-role ${isCurrent ? 'is-current' : ''}`}
                initial={reducedMotion ? false : { opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.45,
                  delay: reducedMotion ? 0 : 0.08 + index * 0.07,
                  ease: [0.2, 0.8, 0.2, 1],
                }}
                onClick={() => choose(item)}
              >
                <span className="welcome-role__meta">
                  <span>{item.kicker}</span>
                  {isCurrent && <em>当前</em>}
                </span>
                <span className="welcome-role__icon">
                  <Icon size={22} aria-hidden="true" />
                </span>
                <strong>{item.label}</strong>
                <p>{item.description}</p>
                <span className="welcome-role__scope">{item.scope}</span>
                <span className="welcome-role__cta">
                  进入 <ArrowRight size={15} aria-hidden="true" />
                </span>
              </motion.button>
            )
          })}
        </div>

        {current && (
          <div className="welcome-continue">
            <button
              type="button"
              className="welcome-continue__link"
              onClick={() => navigate(current.home)}
            >
              继续以{current.label}进入 <ArrowRight size={14} aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
