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
import { CARBON_FACTOR_NOTE } from '../lib/constants'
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
  const steady = Math.abs(scenario.student.delta) <= 8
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
          <p>{scenario.focusDorm.label}（以寝室为最小展示单元）</p>
        </div>
        <div className="dashboard-date">
          <span>演示日期 · {scenario.clock.weekday}</span>
          <strong>{scenario.clock.dateText}</strong>
          <small>数据更新至 {scenario.clock.updatedTo}</small>
        </div>
      </section>

      <div className="shell student-grid">
        <section className="panel today-panel" aria-labelledby="today-heading">
          <div className="panel-heading">
            <div>
              <span className="panel-kicker">TODAY / 今日</span>
              <h2 id="today-heading">用电和自己的基线比一比</h2>
            </div>
            <span
              className={`status-chip status-chip--${steady ? 'green' : 'coral'}`}
            >
              {steady ? '状态平稳' : scenario.student.delta > 0 ? '略高于基线' : '低于基线'}
            </span>
          </div>
          <div className="today-content">
            <EnergyGauge
              value={scenario.student.today}
              target={scenario.student.baseline}
            />
            <div className="today-insights">
              <div>
                <span>较自身近 7 个工作日</span>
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
                <span>当日峰值</span>
                <strong className="tnum">
                  {scenario.student.peakTime} · {Math.round(scenario.student.peakPower)} W
                </strong>
              </div>
            </div>
          </div>
          <div className="context-note">
            <Info size={17} aria-hidden="true" />
            <span>
              当前为<strong>{scenario.name}</strong>
              。比较对象是这间宿舍自己的近期基线，不是全楼排名。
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

        <section className="panel daycurve-panel" aria-labelledby="daycurve-heading">
          <div className="panel-heading panel-heading--chart">
            <div>
              <span className="panel-kicker">TODAY / 当日曲线</span>
              <h2 id="daycurve-heading">今日 15 分钟负荷</h2>
            </div>
            <span className="data-freshness">
              <i /> 更新至 {scenario.clock.updatedTo} · 23:00 断电
            </span>
          </div>
          <div className="chart-legend">
            <span>
              <i className="legend-line legend-line--green" /> 本寝功率
            </span>
          </div>
          <div className="student-chart student-chart--day">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={scenario.student.dayCurve}
                margin={{ top: 10, right: 8, left: -18, bottom: 0 }}
              >
                <CartesianGrid stroke="#ddd8cc" strokeDasharray="2 5" vertical={false} />
                <XAxis
                  dataKey="time"
                  ticks={['06:30', '08:30', '12:00', '13:00', '18:00', '19:30', '21:30', '23:00']}
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: '#6f776f', fontSize: 11 }}
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: '#8a908a', fontSize: 11 }}
                  unit=" W"
                />
                <Tooltip contentStyle={tooltipStyle} />
                <Area
                  type="monotone"
                  dataKey="power"
                  name="功率"
                  stroke="#6e9b18"
                  fill="#b7eb4a"
                  fillOpacity={0.18}
                  strokeWidth={2.4}
                  isAnimationActive={!reducedMotion}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className="trend-summary">
            <CheckCircle2 size={17} aria-hidden="true" />
            <span>
              晨间小峰 → 上课低谷 → 午间回升 → 晚自习离寝回落 → 21:20 后主峰 → 23:00 归零
            </span>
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
              <i className="legend-line legend-line--gray" /> 自身基线
            </span>
            <span>
              <i className="legend-line legend-line--gray" /> 同层均值（参考）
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
                  name="同层均值"
                  stroke="#c4c0b4"
                  fill="none"
                  strokeDasharray="2 4"
                  strokeWidth={1.2}
                  isAnimationActive={!reducedMotion}
                />
                <Area
                  type="monotone"
                  dataKey="自身基线"
                  name="自身基线"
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
                ? '本周期不高于自身近期基线。同层均值只作参考，不作排名。'
                : '本周期略高于自身近期基线。先看自己的变化，再决定要不要改习惯。'}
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
