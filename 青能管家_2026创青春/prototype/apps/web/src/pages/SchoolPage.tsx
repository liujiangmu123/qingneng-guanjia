import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowDownRight,
  ArrowRight,
  BarChart3,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  CircleAlert,
  Clock3,
  Database,
  FileCheck2,
  Info,
  Lightbulb,
  ShieldCheck,
  UserRound,
  Zap,
} from 'lucide-react'
import {
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { AnimatedNumber } from '../components/AnimatedNumber'
import { Delta } from '../components/Delta'
import { EmptyState } from '../components/EmptyState'
import { MetricCard } from '../components/MetricCard'
import { SeverityBadge } from '../components/SeverityBadge'
import { tooltipStyle } from '../components/chart'
import { buildingKeys, type BuildingKey, type ReviewStatus } from '../data'
import { getRoleInfo } from '../lib/constants'
import { formatNumber, formatSigned, roundPercent } from '../lib/format'
import { usePageTitle } from '../lib/usePageTitle'
import { useAppState } from '../state/app-state'
import { useToast } from '../state/toast'

export default function SchoolPage() {
  const { scenario, role, reviewStatuses, setReviewStatus, reducedMotion } =
    useAppState()
  const { showToast } = useToast()
  usePageTitle('学校管理端')
  const roleInfo = getRoleInfo(role)
  const [selectedBuilding, setSelectedBuilding] = useState<BuildingKey>('7号楼北楼')
  const [selectedEventId, setSelectedEventId] = useState(
    scenario.school.events[0]?.id ?? '',
  )
  const [reviewNote, setReviewNote] = useState('')
  const [activityId, setActivityId] = useState(scenario.school.activities[0].id)
  const [eventQuery, setEventQuery] = useState('')

  useEffect(() => {
    setSelectedEventId(scenario.school.events[0]?.id ?? '')
    setActivityId(scenario.school.activities[0].id)
  }, [scenario.id])

  const effectiveStatus = (eventId: string, fallback: ReviewStatus) =>
    reviewStatuses[`${scenario.id}:${eventId}`] ?? fallback

  const selectedEvent =
    scenario.school.events.find((event) => event.id === selectedEventId) ??
    scenario.school.events[0]
  const selectedActivity =
    scenario.school.activities.find((activity) => activity.id === activityId) ??
    scenario.school.activities[0]
  const activityChange = roundPercent(
    ((selectedActivity.after - selectedActivity.before) / selectedActivity.before) * 100,
  )
  const pieData = scenario.school.distribution.map((item) => ({
    name: item.name,
    value: item.value,
  }))
  const pieColors = ['#b7eb4a', '#24483c', '#72847b', '#ff7967', '#d9cfae', '#5a8270']
  const selectedStatus = effectiveStatus(selectedEvent.id, selectedEvent.status)
  const pendingCount = scenario.school.events.filter(
    (event) => effectiveStatus(event.id, event.status) === '待复核',
  ).length
  const visibleEvents = scenario.school.events.filter((event) =>
    `${event.title}${event.location}`.includes(eventQuery.trim()),
  )

  const updateReview = (status: ReviewStatus) => {
    setReviewStatus(selectedEvent.id, status)
    setReviewNote(
      status === '已确认'
        ? `已将“${selectedEvent.title}”标记为已确认`
        : `已将“${selectedEvent.title}”转为需跟进`,
    )
    showToast({
      title: status === '已确认' ? '已确认可解释' : '已转现场跟进',
      description: `${selectedEvent.location} · ${selectedEvent.title}`,
      tone: status === '已确认' ? 'success' : 'info',
    })
  }

  return (
    <div className="dashboard-page school-page page">
      <section className="dashboard-intro shell">
        <div>
          <p className="eyebrow eyebrow--compact">
            <span>7号楼北楼工作台</span>
            <i />
          </p>
          <h1>7号学生宿舍楼北楼</h1>
          <p>
            演示日期 {scenario.clock.dateText} {scenario.clock.weekday} · 36 间六人间样本 ·
            数据更新至 {scenario.clock.updatedTo}
          </p>
          {roleInfo && (
            <span className="scope-chip">
              <ShieldCheck size={13} aria-hidden="true" />
              {roleInfo.label} · {roleInfo.scope}
            </span>
          )}
        </div>
        <label className="search-control">
          <span className="sr-only">搜索异常事件或楼栋</span>
          <input
            type="search"
            value={eventQuery}
            onChange={(event) => setEventQuery(event.target.value)}
            placeholder="筛选异常事件或楼栋"
          />
          <span aria-hidden="true">⌕</span>
        </label>
      </section>

      <div className="shell school-content">
        <section className="metrics-grid" aria-label="总体能耗指标">
          <MetricCard
            label="今日总用电"
            value={<AnimatedNumber value={scenario.school.total} format={formatNumber} />}
            unit="kWh"
            icon={<Zap size={19} />}
            detail={<Delta value={scenario.school.delta} suffix="较参考日" />}
            tone={scenario.school.delta > 6 ? 'coral' : 'green'}
          />
          <MetricCard
            label="寝均用电"
            value={<AnimatedNumber value={scenario.school.avgDorm} decimals={2} />}
            unit="kWh"
            icon={<BarChart3 size={19} />}
            detail={<span>36 间样本当日平均</span>}
          />
          <MetricCard
            label="晚间主峰"
            value={scenario.school.peak}
            icon={<Clock3 size={19} />}
            detail={<span>当日样本峰值时刻</span>}
          />
          <MetricCard
            label="待关注事件"
            value={<AnimatedNumber value={scenario.school.alerts} />}
            unit="项"
            icon={<CircleAlert size={19} />}
            detail={<span>其中 {pendingCount} 项待人工复核</span>}
            tone="coral"
          />
        </section>

        <section className="panel school-trend-panel" aria-labelledby="school-trend-heading">
          <div className="panel-heading panel-heading--chart">
            <div>
              <span className="panel-kicker">OVERVIEW / 分时趋势</span>
              <h2 id="school-trend-heading">{selectedBuilding}今日负荷</h2>
            </div>
            <span className="data-freshness">
              <i /> 数据完整率 {scenario.school.completeness.toFixed(2)}%
            </span>
          </div>
          <div className="building-tabs" role="group" aria-label="选择楼栋">
            {buildingKeys.map((building) => (
              <button
                key={building}
                type="button"
                className={selectedBuilding === building ? 'is-active' : ''}
                aria-pressed={selectedBuilding === building}
                onClick={() => setSelectedBuilding(building)}
              >
                {building}
              </button>
            ))}
          </div>
          <div className="school-trend-chart">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={scenario.school.trend}
                margin={{ top: 14, right: 10, left: -10, bottom: 0 }}
              >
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
                />
                <Tooltip contentStyle={tooltipStyle} />
                <Line
                  type="monotone"
                  dataKey={selectedBuilding}
                  stroke="#6e9b18"
                  strokeWidth={2.8}
                  dot={{ r: 3, fill: '#f8f4ea', strokeWidth: 2 }}
                  activeDot={{ r: 5, fill: '#b7eb4a', stroke: '#17231f' }}
                  isAnimationActive={!reducedMotion}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <div className="chart-footnote">
            <Info size={15} aria-hidden="true" />
            <span>曲线用于发现值得复核的时段，不直接等同于浪费或管理责任。</span>
          </div>
        </section>

        <section className="panel distribution-panel" aria-labelledby="distribution-heading">
          <div className="panel-heading">
            <div>
              <span className="panel-kicker">DISTRIBUTION / 分布</span>
              <h2 id="distribution-heading">今日用电构成</h2>
            </div>
            <span className="unit-label">单位：kWh</span>
          </div>
          <div className="distribution-visual">
            <div className="distribution-pie" aria-label="各宿舍楼用电占比">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    dataKey="value"
                    innerRadius={55}
                    outerRadius={78}
                    paddingAngle={2}
                    stroke="none"
                    isAnimationActive={!reducedMotion}
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={entry.name} fill={pieColors[index]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={tooltipStyle} />
                </PieChart>
              </ResponsiveContainer>
              <div>
                <strong>6</strong>
                <span>层 (36寝)</span>
              </div>
            </div>
            <div className="distribution-list">
              {scenario.school.distribution.map((item, index) => (
                <div key={item.name}>
                  <i style={{ backgroundColor: pieColors[index] }} />
                  <span>{item.name}</span>
                  <strong className="tnum">{item.value.toLocaleString('zh-CN')}</strong>
                  <small className={item.change > 0 ? 'is-up' : 'is-down'}>
                    {formatSigned(item.change)}
                  </small>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="panel event-panel" aria-labelledby="events-heading">
          <div className="panel-heading">
            <div>
              <span className="panel-kicker">EVENTS / 异常事件</span>
              <h2 id="events-heading">需要看一眼的变化</h2>
            </div>
            <span className="unit-label">显示 {visibleEvents.length} 项</span>
          </div>
          <div className="event-list">
            {visibleEvents.map((event) => {
              const status = effectiveStatus(event.id, event.status)
              return (
                <button
                  type="button"
                  className={`event-row ${selectedEvent.id === event.id ? 'is-selected' : ''}`}
                  key={event.id}
                  aria-pressed={selectedEvent.id === event.id}
                  onClick={() => setSelectedEventId(event.id)}
                >
                  <SeverityBadge value={event.severity} />
                  <span className="event-row__main">
                    <strong>{event.title}</strong>
                    <small>
                      {event.location} · {event.time}
                    </small>
                  </span>
                  <span
                    className={`review-status review-status--${status === '需跟进' ? 'follow' : status === '已确认' ? 'done' : 'pending'}`}
                  >
                    {status}
                  </span>
                  <ChevronRight size={17} aria-hidden="true" />
                </button>
              )
            })}
            {visibleEvents.length === 0 && (
              <EmptyState
                art="search"
                title="没有匹配的异常事件"
                description="换一个关键词，或清除当前筛选。"
                action={
                  <button
                    type="button"
                    className="button button--secondary button--small"
                    onClick={() => setEventQuery('')}
                  >
                    清除筛选
                  </button>
                }
              />
            )}
          </div>
        </section>

        <aside className="panel review-panel" aria-labelledby="review-heading">
          <div className="review-panel__top">
            <div>
              <span className="panel-kicker">人工复核</span>
              <h2 id="review-heading">{selectedEvent.title}</h2>
              <p>
                {selectedEvent.location} · {selectedEvent.time}
              </p>
            </div>
            <SeverityBadge value={selectedEvent.severity} />
          </div>
          <div className="event-comparison">
            <div>
              <span>事件读数</span>
              <strong className="tnum">{selectedEvent.value}</strong>
            </div>
            <ArrowRight size={18} aria-hidden="true" />
            <div>
              <span>参考范围</span>
              <strong className="tnum">{selectedEvent.baseline}</strong>
            </div>
          </div>
          <div className="review-explanation">
            <Lightbulb size={18} aria-hidden="true" />
            <p>{selectedEvent.explanation}</p>
          </div>
          <div className="review-evidence">
            <span>支持信息</span>
            <ul>
              {selectedEvent.evidence.map((item) => (
                <li key={item}>
                  <Check size={13} />
                  {item}
                </li>
              ))}
            </ul>
          </div>
          <div className="review-current-status">
            当前状态：<strong>{selectedStatus}</strong>
          </div>
          <div className="review-actions">
            <button
              type="button"
              className="button button--secondary button--small"
              onClick={() => updateReview('已确认')}
            >
              <CheckCircle2 size={16} />
              确认可解释
            </button>
            <button
              type="button"
              className="button button--coral button--small"
              onClick={() => updateReview('需跟进')}
            >
              <FileCheck2 size={16} />
              转现场跟进
            </button>
          </div>
          <p className="review-live" aria-live="polite">
            {reviewNote}
          </p>
        </aside>

        <section className="panel activity-panel" aria-labelledby="activity-heading">
          <div className="panel-heading">
            <div>
              <span className="panel-kicker">CAMPAIGN / 活动效果</span>
              <h2 id="activity-heading">活动前后观察</h2>
            </div>
            <label className="inline-select">
              <span className="sr-only">选择活动</span>
              <select
                value={selectedActivity.id}
                onChange={(event) => setActivityId(event.target.value)}
              >
                {scenario.school.activities.map((activity) => (
                  <option value={activity.id} key={activity.id}>
                    {activity.name}
                  </option>
                ))}
              </select>
              <ChevronDown size={15} />
            </label>
          </div>
          <div className="activity-content">
            <div className="activity-copy">
              <span>{selectedActivity.period}</span>
              <h3>{selectedActivity.name}</h3>
              <p>{selectedActivity.note}</p>
              <div className="activity-meta">
                <span>
                  <UserRound size={15} /> 仿真参与{' '}
                  {selectedActivity.participants.toLocaleString('zh-CN')} 人 / 18 寝
                </span>
                <span>
                  <ShieldCheck size={15} /> 已做同周期校正
                </span>
              </div>
            </div>
            <div className="before-after">
              <div>
                <span>活动前</span>
                <strong className="tnum">{selectedActivity.before}</strong>
                <small>kWh / 寝·周</small>
              </div>
              <div className="change-pill">
                <ArrowDownRight size={17} />
                {activityChange}%
              </div>
              <div>
                <span>活动后</span>
                <strong className="tnum">{selectedActivity.after}</strong>
                <small>kWh / 寝·周</small>
              </div>
            </div>
          </div>
        </section>

        <section className="data-quality-strip">
          <div>
            <Database size={19} aria-hidden="true" />
            <span>
              <strong>数据质量提示</strong>
              {scenario.id === 'data-quality'
                ? '已标记采集跳变，相关时段不进入积分与成效计算。'
                : `当前样本完整率 ${scenario.school.completeness.toFixed(2)}%，仍先看质量再下判断。`}
            </span>
          </div>
          <Link to="/data">
            查看口径与边界 <ArrowRight size={15} />
          </Link>
        </section>
      </div>
    </div>
  )
}
