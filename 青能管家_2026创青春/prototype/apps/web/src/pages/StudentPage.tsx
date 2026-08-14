import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  BellRing,
  Check,
  CheckCircle2,
  ChevronDown,
  Eye,
  Info,
  Lightbulb,
  Sparkles,
  Trophy,
} from 'lucide-react'
import { motion } from 'motion/react'
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { AnimatedNumber } from '../components/AnimatedNumber'
import { Delta } from '../components/Delta'
import { EnergyGauge } from '../components/EnergyGauge'
import { tooltipStyle } from '../components/chart'
import { CARBON_FACTOR_NOTE, PROTO_DATE_TEXT, PROTO_UPDATED_TEXT } from '../lib/constants'
import { usePageTitle } from '../lib/usePageTitle'
import { useAppState } from '../state/app-state'
import { useToast } from '../state/toast'

export default function StudentPage() {
  const { scenario, settings, completedTasks, toggleTask, reducedMotion } = useAppState()
  const { showToast } = useToast()
  usePageTitle('学生端')
  const [period, setPeriod] = useState<'week' | 'month'>('week')
  const [showEvidence, setShowEvidence] = useState(false)
  const [announcement, setAnnouncement] = useState('')

  const tasks = scenario.student.tasks
  const completedCount = tasks.filter((task) => completedTasks[task.id]).length
  const earnedPoints = tasks.reduce(
    (total, task) => total + (completedTasks[task.id] ? task.points : 0),
    0,
  )
  const currentPoints = scenario.student.points + earnedPoints
  const levelProgress = currentPoints % 120
  const trend =
    period === 'week' ? scenario.student.weekTrend : scenario.student.monthTrend

  const handleTask = (taskId: string, taskTitle: string, points: number) => {
    const completed = toggleTask(taskId)
    if (completed) {
      setAnnouncement(`已完成“${taskTitle}”，获得 ${points} 积分`)
      showToast({
        title: `+${points} 积分`,
        description: `已完成「${taskTitle}」`,
        tone: 'success',
      })
    } else {
      setAnnouncement(`已取消“${taskTitle}”的完成状态`)
      showToast({
        title: '已放回待办',
        description: `「${taskTitle}」已取消完成状态`,
        tone: 'info',
      })
    }
  }

  return (
    <div className="dashboard-page page">
      <section className="dashboard-intro shell">
        <div>
          <p className="eyebrow eyebrow--compact">
            <span>我的能源日常</span>
            <i />
          </p>
          <h1>晚上好，{settings.nickname || '小青'}。</h1>
          <p>7号学生宿舍楼北楼 · 3 层 · 7N-S12（以寝室为最小展示单元）</p>
        </div>
        <div className="dashboard-date">
          <span>原型日期</span>
          <strong>{PROTO_DATE_TEXT}</strong>
          <small>数据更新于 {PROTO_UPDATED_TEXT}</small>
        </div>
      </section>

      <div className="shell student-grid">
        <section className="panel today-panel" aria-labelledby="today-heading">
          <div className="panel-heading">
            <div>
              <span className="panel-kicker">TODAY / 今日</span>
              <h2 id="today-heading">用电在目标线附近</h2>
            </div>
            <span
              className={`status-chip status-chip--${scenario.student.delta > 0 ? 'coral' : 'green'}`}
            >
              {scenario.student.delta > 0 ? '可优化' : '状态平稳'}
            </span>
          </div>
          <div className="today-content">
            <EnergyGauge
              value={scenario.student.today}
              target={scenario.student.target}
            />
            <div className="today-insights">
              <div>
                <span>较自身基线</span>
                <Delta value={scenario.student.delta} suffix="" />
              </div>
              <div>
                <span>估算碳排放</span>
                <strong>
                  <AnimatedNumber value={scenario.student.carbon} decimals={2} />{' '}
                  kgCO₂
                </strong>
                <small>{CARBON_FACTOR_NOTE}</small>
              </div>
              <div>
                <span>目标余量</span>
                <strong className="tnum">
                  {scenario.student.target - scenario.student.today >= 0
                    ? `${(scenario.student.target - scenario.student.today).toFixed(2)} kWh`
                    : `超出 ${(scenario.student.today - scenario.student.target).toFixed(2)} kWh`}
                </strong>
              </div>
            </div>
          </div>
          <div className="context-note">
            <Info size={17} aria-hidden="true" />
            <span>
              当前为<strong>{scenario.name}</strong>
              仿真场景；评价以自身历史基线为主，不进行跨情境硬比较。
            </span>
          </div>
        </section>

        <section className="panel growth-panel" aria-labelledby="growth-heading">
          <div className="panel-heading">
            <div>
              <span className="panel-kicker">GROWTH / 成长</span>
              <h2 id="growth-heading">青芽 Lv.{scenario.student.level}</h2>
            </div>
            <Trophy size={22} aria-hidden="true" />
          </div>
          <div className="points-row">
            <strong>
              <AnimatedNumber value={currentPoints} />
            </strong>
            <span>行动积分</span>
            {earnedPoints > 0 && <em className="tnum">+{earnedPoints}</em>}
          </div>
          <div className="level-progress">
            <div className="level-progress__labels">
              <span>当前等级</span>
              <span>距下一等级 {120 - levelProgress} 分</span>
            </div>
            <div
              className="progress-track"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={120}
              aria-valuenow={levelProgress}
              aria-label="等级成长进度"
            >
              <span style={{ width: `${(levelProgress / 120) * 100}%` }} />
            </div>
          </div>
          <div className="streak-row">
            <span className="streak-icon">
              <Sparkles size={17} aria-hidden="true" />
            </span>
            <div>
              <strong>连续行动 {scenario.student.streak} 天</strong>
              <span>再坚持 1 天，解锁「稳定节拍」徽章</span>
            </div>
          </div>
          <div className="week-dots" aria-label="本周行动记录">
            {['一', '二', '三', '四', '五', '六', '日'].map((day, index) => (
              <div key={day}>
                <span className={index < 5 || completedCount > 0 ? 'is-done' : ''}>
                  {index < 5 || completedCount > 0 ? <Check size={13} /> : day}
                </span>
                <small>{day}</small>
              </div>
            ))}
          </div>
        </section>

        <section className="panel trend-panel" aria-labelledby="student-trend-heading">
          <div className="panel-heading panel-heading--chart">
            <div>
              <span className="panel-kicker">TREND / 趋势</span>
              <h2 id="student-trend-heading">用电趋势</h2>
            </div>
            <div className="segmented-control" aria-label="趋势时间范围">
              <button
                type="button"
                className={period === 'week' ? 'is-active' : ''}
                aria-pressed={period === 'week'}
                onClick={() => setPeriod('week')}
              >
                近 7 日
              </button>
              <button
                type="button"
                className={period === 'month' ? 'is-active' : ''}
                aria-pressed={period === 'month'}
                onClick={() => setPeriod('month')}
              >
                近 4 周
              </button>
            </div>
          </div>
          <div className="chart-legend">
            <span>
              <i className="legend-line legend-line--green" /> 我的寝室
            </span>
            <span>
              <i className="legend-line legend-line--gray" /> 同层均值
            </span>
          </div>
          <div className="student-chart">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trend} margin={{ top: 10, right: 4, left: -24, bottom: 0 }}>
                <CartesianGrid stroke="#ddd8cc" strokeDasharray="2 5" vertical={false} />
                <XAxis
                  dataKey="label"
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: '#6f776f', fontSize: 12 }}
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: '#8a908a', fontSize: 11 }}
                  unit=" kWh"
                />
                <Tooltip contentStyle={tooltipStyle} />
                <Area
                  type="monotone"
                  dataKey="同层均值"
                  stroke="#99a099"
                  fill="#99a099"
                  fillOpacity={0.04}
                  strokeDasharray="4 5"
                  strokeWidth={1.5}
                  isAnimationActive={!reducedMotion}
                />
                <Area
                  type="monotone"
                  dataKey="用电"
                  stroke="#6e9b18"
                  fill="#b7eb4a"
                  fillOpacity={0.16}
                  strokeWidth={2.5}
                  isAnimationActive={!reducedMotion}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className="trend-summary">
            <CheckCircle2 size={17} aria-hidden="true" />
            <span>
              {scenario.student.delta <= 0
                ? '本周期整体低于同层参考，晚间基线相对稳定。'
                : '本周期高于同层参考，主要差异集中在异常标记时段。'}
            </span>
          </div>
        </section>

        <section className="panel anomaly-panel" aria-labelledby="anomaly-heading">
          <div className="panel-heading">
            <div>
              <span className="panel-kicker">WHY / 异常解释</span>
              <h2 id="anomaly-heading">这段变化，可能发生了什么？</h2>
            </div>
            <span
              className={`severity severity--${scenario.student.anomaly.severity === '需留意' ? 'high' : 'low'}`}
            >
              {scenario.student.anomaly.severity}
            </span>
          </div>
          <div className="anomaly-highlight">
            <span className="anomaly-icon">
              <BellRing size={20} aria-hidden="true" />
            </span>
            <div>
              <strong>{scenario.student.anomaly.title}</strong>
              <span>
                {scenario.student.anomaly.period} · {scenario.student.anomaly.change}
              </span>
            </div>
          </div>
          <p className="anomaly-explanation">
            {scenario.student.anomaly.explanation}
          </p>
          <button
            type="button"
            className="evidence-toggle"
            aria-expanded={showEvidence}
            onClick={() => setShowEvidence((current) => !current)}
          >
            <span>
              <Eye size={16} aria-hidden="true" />
              查看判断依据
            </span>
            <span>
              置信度 {scenario.student.anomaly.confidence}%
              <ChevronDown className={showEvidence ? 'is-rotated' : ''} size={16} />
            </span>
          </button>
          {showEvidence && (
            <motion.ul
              className="evidence-list"
              initial={reducedMotion ? false : { opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
            >
              {scenario.student.anomaly.signals.map((signal) => (
                <li key={signal}>
                  <span />
                  {signal}
                </li>
              ))}
            </motion.ul>
          )}
          <div className="explanation-boundary">
            这是基于曲线特征的可能解释，不识别具体个人行为，也不作为评价或处罚依据。
          </div>
          <Link className="panel-link" to="/notifications">
            在通知中心查看全部提醒 <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </section>

        <section className="panel tasks-panel" aria-labelledby="tasks-heading">
          <div className="panel-heading">
            <div>
              <span className="panel-kicker">ACTION / 今日建议</span>
              <h2 id="tasks-heading">选一件小事，今天完成</h2>
            </div>
            <span className="task-count tnum">
              {completedCount}/{tasks.length} 完成
            </span>
          </div>
          <div className="task-list">
            {tasks.map((task) => {
              const isDone = Boolean(completedTasks[task.id])
              return (
                <article className={`task-item ${isDone ? 'is-done' : ''}`} key={task.id}>
                  <button
                    type="button"
                    className="task-check"
                    aria-pressed={isDone}
                    aria-label={`${isDone ? '取消完成' : '完成'}：${task.title}`}
                    onClick={() => handleTask(task.id, task.title, task.points)}
                  >
                    {isDone ? <Check size={16} /> : <span />}
                  </button>
                  <div>
                    <h3>{task.title}</h3>
                    <p>{task.detail}</p>
                    <span>{task.saving}</span>
                  </div>
                  <strong className="tnum">+{task.points}</strong>
                </article>
              )
            })}
          </div>
          <p className="sr-only" aria-live="polite">
            {announcement}
          </p>
        </section>

        <aside className="student-tip">
          <span>
            <Lightbulb size={18} aria-hidden="true" />
          </span>
          <div>
            <strong>今日小知识</strong>
            <p>“用得少”不是唯一目标。合理需求、舒适与安全始终优先于数字变化。</p>
          </div>
          <Link to="/data" aria-label="查看数据说明">
            <ArrowRight size={17} />
          </Link>
        </aside>
      </div>
    </div>
  )
}
