import { Link } from 'react-router-dom'
import { ArrowRight, Building2, Sparkles, UserRound } from 'lucide-react'
import { motion } from 'motion/react'
import { Area, AreaChart, ResponsiveContainer } from 'recharts'
import { AnimatedNumber } from '../components/AnimatedNumber'
import { Delta } from '../components/Delta'
import { getRoleInfo, isManagerRole } from '../lib/constants'
import { formatNumber } from '../lib/format'
import { usePageTitle } from '../lib/usePageTitle'
import { useAppState } from '../state/app-state'

export default function HomePage() {
  const { scenario, role, reducedMotion } = useAppState()
  usePageTitle()
  const manager = isManagerRole(role)
  const roleInfo = getRoleInfo(role)
  const maxFloor = Math.max(
    ...scenario.school.distribution.map((entry) => entry.value),
    0.1,
  )

  return (
    <div className="home-page page">
      <section className="hero-section shell">
        <motion.div
          className="hero-copy"
          initial={reducedMotion ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: [0.2, 0.8, 0.2, 1] }}
        >
          <p className="eyebrow">
            <span>
              {scenario.clock.dateText} {scenario.clock.weekday}
            </span>
            <i />
          </p>
          <h1>
            今天这栋楼
            <br />
            用了多少电？
          </h1>
          <p className="hero-lead">
            学生看自己寝室，后勤看整栋楼。先看数，再决定要不要管一眼。
          </p>
          <div className="hero-actions">
            <Link className="button button--primary" to={roleInfo?.home ?? '/student'}>
              {manager ? '打开楼栋工作台' : '看我的用电'}
              <ArrowRight size={17} aria-hidden="true" />
            </Link>
            <Link className="button button--secondary" to="/report">
              本周报告
            </Link>
          </div>
        </motion.div>

        <motion.div
          className="hero-visual"
          initial={reducedMotion ? false : { opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6, delay: 0.08 }}
        >
          <div className="hero-visual__topline">
            <span className="live-dot">
              <i />
              已更新
            </span>
            <span>{scenario.clock.updatedTo}</span>
          </div>
          <div className="hero-energy">
            <span>7号楼北楼今日用电</span>
            <strong>
              <AnimatedNumber value={scenario.school.total} format={formatNumber} />
              <small> kWh</small>
            </strong>
            <Delta value={scenario.school.delta} suffix="较昨天" />
          </div>
          <div className="hero-chart" aria-label="7号楼北楼用电趋势图">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={scenario.school.trend}>
                <Area
                  type="monotone"
                  dataKey="7号楼北楼"
                  stroke="#b7eb4a"
                  strokeWidth={2.5}
                  fill="#b7eb4a"
                  fillOpacity={0.12}
                  isAnimationActive={!reducedMotion}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className="hero-visual__footer">
            <div>
              <span>晚间高峰</span>
              <strong className="tnum">{scenario.school.peak}</strong>
            </div>
            <div>
              <span>待核事项</span>
              <strong className="tnum">{scenario.school.alerts} 项</strong>
            </div>
          </div>
        </motion.div>
      </section>

      <section className="roles-section shell">
        <div className="section-heading">
          <div>
            <h2>从哪一头看。</h2>
          </div>
          <p>同一栋楼的数，学生和学校各看各的。</p>
        </div>
        <div className="role-cards">
          <Link className="role-card role-card--student" to="/student">
            <div className="role-card__meta">
              <span>我的寝室</span>
              <UserRound size={22} aria-hidden="true" />
            </div>
            <div className="role-card__graphic" aria-hidden="true">
              <div className="orb">
                <span className="tnum">{scenario.student.today}</span>
                <small>kWh 今日</small>
              </div>
              <div className="mini-streak">
                <Sparkles size={15} />
                连续 {scenario.student.streak} 天
              </div>
            </div>
            <div>
              <h3>我的用电</h3>
              <p>今天用了多少、和自己比怎样、有没有要处理的提醒。</p>
              <span className="text-link">
                打开 <ArrowRight size={16} />
              </span>
            </div>
          </Link>

          <Link className="role-card role-card--school" to="/school">
            <div className="role-card__meta">
              <span>楼栋</span>
              <Building2 size={22} aria-hidden="true" />
            </div>
            <div className="campus-bars" aria-hidden="true">
              {scenario.school.distribution.map((item) => (
                <span
                  key={item.name}
                  style={{
                    height: `${Math.max(22, (item.value / maxFloor) * 100)}%`,
                  }}
                />
              ))}
            </div>
            <div>
              <h3>楼栋工作台</h3>
              <p>全楼汇总、待核查、各层用电和活动前后变化。</p>
              <span className="text-link">
                打开 <ArrowRight size={16} />
              </span>
            </div>
          </Link>
        </div>
      </section>
    </div>
  )
}
