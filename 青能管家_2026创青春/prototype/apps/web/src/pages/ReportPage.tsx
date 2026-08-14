import { useMemo, useState } from 'react'
import {
  BarChart3,
  CalendarRange,
  Database,
  FileCheck2,
  Leaf,
  Printer,
  Sparkles,
  Trophy,
  Zap,
} from 'lucide-react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { AnimatedNumber } from '../components/AnimatedNumber'
import { BrandMark } from '../components/BrandMark'
import { Delta } from '../components/Delta'
import { MetricCard } from '../components/MetricCard'
import { tooltipStyle } from '../components/chart'
import {
  buildCampusReport,
  buildPersonalReport,
  type ReportPeriod,
} from '../data'
import {
  CARBON_FACTOR_NOTE,
  PROTO_MONTH_RANGE_TEXT,
  PROTO_WEEK_RANGE_TEXT,
  SIMULATION_NOTE,
  isManagerRole,
} from '../lib/constants'
import { formatNumber } from '../lib/format'
import { usePageTitle } from '../lib/usePageTitle'
import { useAppState } from '../state/app-state'

export default function ReportPage() {
  const {
    scenario,
    role,
    settings,
    completedTasks,
    reviewStatuses,
    reducedMotion,
  } = useAppState()
  usePageTitle('周期报告')
  const [period, setPeriod] = useState<ReportPeriod>('week')

  const manager = isManagerRole(role)
  const personal = useMemo(
    () => buildPersonalReport(scenario, period),
    [scenario, period],
  )
  const campus = useMemo(
    () => buildCampusReport(scenario, period, reviewStatuses),
    [scenario, period, reviewStatuses],
  )

  const tasks = scenario.student.tasks
  const earnedPoints = tasks.reduce(
    (total, task) => total + (completedTasks[task.id] ? task.points : 0),
    0,
  )
  const tasksDone = tasks.filter((task) => completedTasks[task.id]).length
  const totalPoints = scenario.student.points + earnedPoints

  const periodLabel = period === 'week' ? '周报' : '月报'
  const rangeText = period === 'week' ? PROTO_WEEK_RANGE_TEXT : PROTO_MONTH_RANGE_TEXT

  return (
    <div className="dashboard-page report-page page">
      <div className="print-header" aria-hidden="true">
        <div className="print-header__brand">
          <BrandMark />
          <strong>青能管家</strong>
        </div>
        <div className="print-header__title">
          <h2>
            {manager ? '7号楼北楼' : '我的'}仿真{periodLabel} · {scenario.name}
          </h2>
          <p>
            {rangeText} · 生成于 {scenario.clock.dateText} {scenario.clock.updatedTo}
          </p>
        </div>
        <p className="print-header__note">
          原型仿真数据 · 不代表真实接入、试点或节能成效
        </p>
      </div>

      <section className="dashboard-intro shell">
        <div>
          <p className="eyebrow eyebrow--compact">
            <span>周期报告 · REPORT</span>
            <i />
          </p>
          <h1>
            仿真{periodLabel} · {scenario.shortName}
          </h1>
          <p>
            {rangeText} ·{' '}
            {manager ? '7号楼北楼（36间寝室）' : `${settings.nickname || '小青'}的寝室口径`}
          </p>
        </div>
        <div className="report-toolbar">
          <div className="segmented-control" aria-label="报告周期">
            <button
              type="button"
              className={period === 'week' ? 'is-active' : ''}
              aria-pressed={period === 'week'}
              onClick={() => setPeriod('week')}
            >
              周报
            </button>
            <button
              type="button"
              className={period === 'month' ? 'is-active' : ''}
              aria-pressed={period === 'month'}
              onClick={() => setPeriod('month')}
            >
              月报
            </button>
          </div>
          <button
            type="button"
            className="button button--primary button--small"
            onClick={() => window.print()}
          >
            <Printer size={15} aria-hidden="true" />
            打印 / 导出 PDF
          </button>
        </div>
      </section>

      <div className="shell report-content">
        <div className="report-banner">
          <Database size={15} aria-hidden="true" />
          <span>
            {SIMULATION_NOTE} 当前场景：{scenario.name}。
          </span>
        </div>

        {manager ? (
          <>
            <section className="metrics-grid" aria-label="7号楼北楼周期指标">
              <MetricCard
                label={`${periodLabel}用电合计`}
                value={<AnimatedNumber value={campus.totalKwh} format={formatNumber} />}
                unit="kWh"
                icon={<Zap size={19} />}
                detail={<Delta value={campus.deltaPercent} suffix="较参考期" />}
                tone={campus.deltaPercent > 6 ? 'coral' : 'green'}
              />
              <MetricCard
                label="估算碳排放"
                value={<AnimatedNumber value={campus.carbonKg} format={formatNumber} />}
                unit="kgCO₂"
                icon={<Leaf size={19} />}
                detail={<span>按 0.4471 kgCO₂/kWh 估算</span>}
              />
              <MetricCard
                label="事件复核进度"
                value={
                  <span className="tnum">
                    {campus.events.confirmed + campus.events.follow}/
                    {campus.events.total}
                  </span>
                }
                icon={<FileCheck2 size={19} />}
                detail={
                  <span>
                    已确认 {campus.events.confirmed} · 需跟进 {campus.events.follow}
                  </span>
                }
                tone="green"
              />
              <MetricCard
                label="高风险事件"
                value={<AnimatedNumber value={campus.events.high} />}
                unit="项"
                icon={<BarChart3 size={19} />}
                detail={<span>待处理 {campus.events.open} 项</span>}
                tone={campus.events.high > 0 ? 'coral' : 'green'}
              />
            </section>

            <section className="panel report-chart-panel" aria-labelledby="campus-chart-heading">
              <div className="panel-heading">
                <div>
                  <span className="panel-kicker">TREND / 周期走势</span>
                  <h2 id="campus-chart-heading">7号楼北楼{period === 'week' ? '逐日' : '逐周'}用电</h2>
                </div>
                <span className="unit-label">单位：kWh</span>
              </div>
              <div className="report-chart">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={campus.series}
                    margin={{ top: 14, right: 8, left: -6, bottom: 0 }}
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
                    <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'rgba(23, 35, 31, 0.05)' }} />
                    <Bar
                      dataKey="用电"
                      fill="#b7eb4a"
                      stroke="#6e9b18"
                      strokeWidth={1}
                      radius={[6, 6, 0, 0]}
                      isAnimationActive={!reducedMotion}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="chart-footnote">
                <CalendarRange size={15} aria-hidden="true" />
                <span>周期序列由同一套 15 分钟仿真数据按日/周汇总，不是另写的漂亮数字。</span>
              </div>
            </section>

            <section className="panel report-side-panel" aria-labelledby="distribution-report-heading">
              <div className="panel-heading">
                <div>
                  <span className="panel-kicker">DISTRIBUTION / 构成</span>
                  <h2 id="distribution-report-heading">楼层用电构成</h2>
                </div>
              </div>
              <div className="report-distribution">
                {campus.distribution.map((item) => (
                  <div key={item.name}>
                    <span>{item.name}</span>
                    <div
                      className="report-distribution__bar"
                      role="presentation"
                    >
                      <i
                        style={{
                          width: `${Math.round((item.value / campus.distribution[0].value) * 100)}%`,
                        }}
                      />
                    </div>
                    <strong className="tnum">{item.value.toLocaleString('zh-CN')}</strong>
                  </div>
                ))}
              </div>
              <div className="report-note">
                构成为当日快照口径；楼层对比仅用于发现值得复核的差异。
              </div>
            </section>
          </>
        ) : (
          <>
            <section className="metrics-grid" aria-label="个人周期指标">
              <MetricCard
                label={`${periodLabel}用电合计`}
                value={<AnimatedNumber value={personal.usageKwh} decimals={1} />}
                unit="kWh"
                icon={<Zap size={19} />}
                detail={<Delta value={personal.deltaPercent} suffix="较自身基线" />}
                tone={personal.deltaPercent > 0 ? 'coral' : 'green'}
              />
              <MetricCard
                label="估算碳排放"
                value={<AnimatedNumber value={personal.carbonKg} decimals={2} />}
                unit="kgCO₂"
                icon={<Leaf size={19} />}
                detail={<span>按 0.4471 kgCO₂/kWh 估算</span>}
              />
              <MetricCard
                label="行动积分"
                value={<AnimatedNumber value={totalPoints} />}
                unit="分"
                icon={<Trophy size={19} />}
                detail={
                  <span>
                    本期任务 +{earnedPoints} · 完成 {tasksDone}/{tasks.length}
                  </span>
                }
                tone="green"
              />
              <MetricCard
                label="连续行动"
                value={<AnimatedNumber value={scenario.student.streak} />}
                unit="天"
                icon={<Sparkles size={19} />}
                detail={<span>保持节拍即可解锁新徽章</span>}
              />
            </section>

            <section className="panel report-chart-panel" aria-labelledby="personal-chart-heading">
              <div className="panel-heading">
                <div>
                  <span className="panel-kicker">TREND / 周期走势</span>
                  <h2 id="personal-chart-heading">我的{period === 'week' ? '逐日' : '逐周'}用电</h2>
                </div>
                <span className="unit-label">单位：kWh</span>
              </div>
              <div className="chart-legend">
                <span>
                  <i className="legend-line legend-line--green" /> 我的寝室
                </span>
                <span>
                  <i className="legend-line legend-line--gray" /> 自身基线
                </span>
              </div>
              <div className="report-chart">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={personal.trend}
                    margin={{ top: 10, right: 4, left: -24, bottom: 0 }}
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
                      unit=" kWh"
                    />
                    <Tooltip contentStyle={tooltipStyle} />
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
              <div className="chart-footnote">
                <CalendarRange size={15} aria-hidden="true" />
                <span>评价以自身历史基线为主，同层数字只作参考。</span>
              </div>
            </section>

            <section className="panel report-side-panel" aria-labelledby="highlight-heading">
              <div className="panel-heading">
                <div>
                  <span className="panel-kicker">HIGHLIGHTS / 亮点</span>
                  <h2 id="highlight-heading">本期观察</h2>
                </div>
              </div>
              <ul className="report-highlights">
                <li>
                  <span>最省的一天</span>
                  <strong className="tnum">
                    {personal.bestPoint.label} · {personal.bestPoint.用电} kWh
                  </strong>
                </li>
                <li>
                  <span>用电最多的一天</span>
                  <strong className="tnum">
                    {personal.peakPoint.label} · {personal.peakPoint.用电} kWh
                  </strong>
                </li>
                <li>
                  <span>自身基线合计</span>
                  <strong className="tnum">{personal.referenceKwh} kWh</strong>
                </li>
                <li>
                  <span>异常状态</span>
                  <strong>{scenario.student.anomaly.title}</strong>
                </li>
              </ul>
              <div className="report-note">{CARBON_FACTOR_NOTE}。</div>
            </section>
          </>
        )}

        <section className="panel report-activity-panel" aria-labelledby="report-activity-heading">
          <div className="panel-heading">
            <div>
              <span className="panel-kicker">CAMPAIGN / 活动效果</span>
              <h2 id="report-activity-heading">活动前后观察（仿真）</h2>
            </div>
            <span className="unit-label">kWh / 寝·周</span>
          </div>
          <div className="report-table-wrap">
            <table className="report-table">
              <thead>
                <tr>
                  <th scope="col">活动</th>
                  <th scope="col">周期</th>
                  <th scope="col">仿真参与</th>
                  <th scope="col">活动前</th>
                  <th scope="col">活动后</th>
                  <th scope="col">相对变化</th>
                </tr>
              </thead>
              <tbody>
                {campus.activities.map((activity) => (
                  <tr key={activity.id}>
                    <th scope="row">{activity.name}</th>
                    <td>{activity.period}</td>
                    <td className="tnum">
                      {activity.participants.toLocaleString('zh-CN')} 人
                    </td>
                    <td className="tnum">{activity.before}</td>
                    <td className="tnum">{activity.after}</td>
                    <td className="tnum report-table__change">
                      {activity.changePercent}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="report-note">
            前后差异为仿真条件下经同周期校正的相关变化，不构成因果证明，也不代表真实活动成效。
          </div>
        </section>

        <section className="report-boundary">
          <h2>报告边界说明</h2>
          <ul>
            <li>
              本报告由「{scenario.name}」仿真场景生成，周期为 {rangeText}
              ，属于仿真周期报告，不代表真实成效。
            </li>
            <li>{CARBON_FACTOR_NOTE}，仅用于教育性展示，不用于碳交易或核算结论。</li>
            <li>任务完成与复核记录来自本机演示状态；真实评估需试点数据与对照设计。</li>
          </ul>
          <p>
            生成时间：{scenario.clock.dateText} {scenario.clock.updatedTo}（演示时钟） ·
            青能管家原型仿真演示
          </p>
        </section>
      </div>
    </div>
  )
}
