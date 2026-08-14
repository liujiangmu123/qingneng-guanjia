import { Link } from 'react-router-dom'
import {
  Activity,
  ArrowRight,
  ArrowRightLeft,
  ArrowUpRight,
  BookOpen,
  Building2,
  FileCheck2,
  Leaf,
  Lightbulb,
  Sparkles,
  UserRound,
} from 'lucide-react'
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
            <span>演示日期 {scenario.clock.dateText} · 7号楼北楼 36 间样本</span>
            <i />
          </p>
          <h1>
            把每一度电，
            <br />
            变成<span className="accent-underline">看得懂</span>的校园行动。
          </h1>
          <p className="hero-lead">
            复用学校已有宿舍用能数据，让学生看见今天用了多少、和自己比怎样、改习惯后有没有变化。
          </p>
          <div className="hero-actions">
            {manager ? (
              <Link className="button button--primary" to="/school">
                进入学校管理端
                <ArrowRight size={17} aria-hidden="true" />
              </Link>
            ) : (
              <Link className="button button--primary" to="/student">
                体验学生端
                <ArrowRight size={17} aria-hidden="true" />
              </Link>
            )}
            <Link className="button button--secondary" to="/report">
              查看周期报告
            </Link>
          </div>
          <div className="hero-proof">
            <div>
              <strong>01</strong>
              <span>看见日常变化</span>
            </div>
            <div>
              <strong>02</strong>
              <span>理解异常缘由</span>
            </div>
            <div>
              <strong>03</strong>
              <span>完成微小行动</span>
            </div>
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
              {scenario.shortName}
            </span>
            <span>更新至 {scenario.clock.updatedTo}</span>
          </div>
          <div className="hero-energy">
            <span>7号楼北楼今日用电</span>
            <strong>
              <AnimatedNumber value={scenario.school.total} format={formatNumber} />
              <small> kWh</small>
            </strong>
            <Delta value={scenario.school.delta} suffix="较参考日" />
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
              <span>晚间峰值时段</span>
              <strong className="tnum">
                {scenario.school.peak} (21:20—23:00)
              </strong>
            </div>
            <div>
              <span>需复核事件</span>
              <strong className="tnum">{scenario.school.alerts} 项</strong>
            </div>
            <span className="visual-arrow" aria-hidden="true">
              <ArrowUpRight />
            </span>
          </div>
          <div className="hero-note-card">
            <Lightbulb size={18} aria-hidden="true" />
            <div>
              <strong>不是一张“成绩单”</strong>
              <span>先核对数据质量与历史基线，再讨论行动。</span>
            </div>
          </div>
        </motion.div>
      </section>

      <section className="manifesto-section">
        <div className="shell manifesto-grid">
          <div className="section-index">01 / 为什么</div>
          <div className="manifesto-copy">
            <p className="overline">从“被提醒”到“愿意行动”</p>
            <h2>学生通常看不到有意义的用电反馈。</h2>
            <p>
              不知道今天用了多少、和自己平时比怎样、改了习惯有没有效果。
              青能管家把已有计量翻译成日常提醒，而不是再做一套后勤大屏。
            </p>
          </div>
          <div className="principle-list">
            <article>
              <span>看见</span>
              <div>
                <h3>一眼知道变化发生在哪</h3>
                <p>日、周、月趋势与自身历史基线并列，优先解释变化而非堆叠参数。</p>
              </div>
            </article>
            <article>
              <span>理解</span>
              <div>
                <h3>异常需要解释，而非归责</h3>
                <p>显示判断依据与置信度，低质量数据自动退出建议计算。</p>
              </div>
            </article>
            <article>
              <span>行动</span>
              <div>
                <h3>建议足够小，也足够具体</h3>
                <p>把目标拆成今日可完成的任务，用成长反馈保持参与感。</p>
              </div>
            </article>
          </div>
        </div>
      </section>

      <section className="roles-section shell">
        <div className="section-heading">
          <div>
            <span className="section-index">02 / 双端协同</span>
            <h2>同一组数据，两种有用的视角。</h2>
          </div>
          <p>学生得到可行动的反馈，学校获得可复核的线索；各自只看需要的信息。</p>
        </div>
        <div className="role-cards">
          <Link className="role-card role-card--student" to="/student">
            <div className="role-card__meta">
              <span>FOR STUDENTS</span>
              <UserRound size={22} aria-hidden="true" />
            </div>
            <div className="role-card__graphic" aria-hidden="true">
              <div className="orb">
                <span className="tnum">{scenario.student.today}</span>
                <small>kWh 今日</small>
              </div>
              <div className="mini-streak">
                <Sparkles size={15} />
                连续行动 {scenario.student.streak} 天
              </div>
            </div>
            <div>
              <h3>学生端 · 我的能源日常</h3>
              <p>今日用电、趋势解释、轻任务、积分与成长路径。</p>
              <span className="text-link">
                {manager ? '需学生身份 · 进入后可一键切换' : '进入仪表盘'}{' '}
                <ArrowRight size={16} />
              </span>
            </div>
          </Link>

          <Link className="role-card role-card--school" to="/school">
            <div className="role-card__meta">
              <span>FOR CAMPUS</span>
              <Building2 size={22} aria-hidden="true" />
            </div>
            <div className="campus-bars" aria-hidden="true">
              {scenario.school.distribution.map((item) => {
                const maxValue = Math.max(
                  ...scenario.school.distribution.map((entry) => entry.value),
                  0.1,
                )
                return (
                  <span
                    key={item.name}
                    style={{
                      height: `${Math.max(22, (item.value / maxValue) * 100)}%`,
                    }}
                  />
                )
              })}
            </div>
            <div>
              <h3>学校端 · 轻量工作台</h3>
              <p>看楼栋汇总、待核查事件、数据质量和任务前后变化。</p>
              <span className="text-link">
                {manager ? '进入管理端' : '需管理身份 · 进入后可一键切换'}{' '}
                <ArrowRight size={16} />
              </span>
            </div>
          </Link>
        </div>
      </section>

      <section className="workflow-section">
        <div className="shell">
          <div className="section-heading section-heading--light">
            <div>
              <span className="section-index">03 / 工作方式</span>
              <h2>先把数据说清楚，再让行动发生。</h2>
            </div>
            <Link className="quiet-link" to="/data">
              查看数据边界 <ArrowRight size={15} />
            </Link>
          </div>
          <div className="workflow-grid">
            {[
              {
                number: '01',
                icon: <Activity />,
                title: '发现变化',
                text: '按时段和楼层整理趋势，先和自己比，不用排名替代判断。',
              },
              {
                number: '02',
                icon: <BookOpen />,
                title: '补充语境',
                text: '结合历史基线、数据完整度与持续时间解释波动。',
              },
              {
                number: '03',
                icon: <FileCheck2 />,
                title: '人工复核',
                text: '高风险与低质量事件保留证据，由管理人员确认状态。',
              },
              {
                number: '04',
                icon: <Leaf />,
                title: '形成行动',
                text: '给出低打扰的小建议，并用前后对比持续观察变化。',
              },
            ].map((item) => (
              <article key={item.number} className="workflow-step">
                <span className="workflow-step__number">{item.number}</span>
                <span className="workflow-step__icon">{item.icon}</span>
                <h3>{item.title}</h3>
                <p>{item.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="home-cta shell">
        <div>
          <p className="overline">现在进入原型</p>
          <h2>选择一个角色，切换一种校园情境。</h2>
        </div>
        <div className="home-cta__actions">
          <Link
            className="button button--primary"
            to={roleInfo?.home ?? '/welcome'}
          >
            {manager ? '进入管理工作台' : '进入我的能源日常'}
            <ArrowRight size={16} />
          </Link>
          <Link className="button button--ink" to="/welcome">
            切换演示身份 <ArrowRightLeft size={16} />
          </Link>
        </div>
      </section>
    </div>
  )
}
