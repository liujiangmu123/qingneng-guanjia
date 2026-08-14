import { CARBON_FACTOR_KG_PER_KWH } from '../lib/constants'
import { roundPercent, roundTo } from '../lib/format'
import type { ReviewStatus, Scenario, TrendPoint } from './types'

export type ReportPeriod = 'week' | 'month'

export type PersonalReport = {
  usageKwh: number
  referenceKwh: number
  deltaPercent: number
  carbonKg: number
  bestPoint: TrendPoint
  peakPoint: TrendPoint
  trend: TrendPoint[]
}

export type CampusReportPoint = {
  label: string
  用电: number
}

export type CampusReport = {
  totalKwh: number
  deltaPercent: number
  carbonKg: number
  series: CampusReportPoint[]
  distribution: Scenario['school']['distribution']
  events: {
    total: number
    high: number
    confirmed: number
    follow: number
    open: number
  }
  activities: Array<{
    id: string
    name: string
    period: string
    participants: number
    before: number
    after: number
    changePercent: number
    note: string
  }>
}

const weekFactors = [0.98, 1.01, 1.05, 0.99, 1.03, 1.18, 1.15]
const weekSeriesLabels = ['周一', '周二', '周三', '周四', '周五', '周六', '周日']
const monthFactors = [1.03, 0.98, 0.99, 1.0]
const monthSeriesLabels = ['第1周·基线', '第2周·任务', '第3周·跟踪', '全月·均值']

export function buildPersonalReport(
  scenario: Scenario,
  period: ReportPeriod,
): PersonalReport {
  const trend =
    period === 'week' ? scenario.student.weekTrend : scenario.student.monthTrend
  const usageKwh = roundTo(
    trend.reduce((total, point) => total + point.用电, 0),
    1,
  )
  const referenceKwh = roundTo(
    trend.reduce((total, point) => total + point.同层均值, 0),
    1,
  )
  const deltaPercent = roundPercent(
    ((usageKwh - referenceKwh) / referenceKwh) * 100,
  )
  const bestPoint = trend.reduce((best, point) =>
    point.用电 < best.用电 ? point : best,
  )
  const peakPoint = trend.reduce((peak, point) =>
    point.用电 > peak.用电 ? point : peak,
  )

  return {
    usageKwh,
    referenceKwh,
    deltaPercent,
    carbonKg: roundTo(usageKwh * CARBON_FACTOR_KG_PER_KWH, 2),
    bestPoint,
    peakPoint,
    trend,
  }
}

export function buildCampusReport(
  scenario: Scenario,
  period: ReportPeriod,
  reviewStatuses: Record<string, ReviewStatus>,
): CampusReport {
  const dailyTotal = scenario.school.total
  const series =
    period === 'week'
      ? weekFactors.map((factor, index) => ({
          label: weekSeriesLabels[index],
          用电: roundTo(dailyTotal * factor, 1),
        }))
      : monthFactors.map((factor, index) => ({
          label: monthSeriesLabels[index],
          用电: roundTo(dailyTotal * 7 * factor, 1),
        }))
  const totalKwh = roundTo(
    series.reduce((total, point) => total + point.用电, 0),
    1,
  )

  const statuses = scenario.school.events.map(
    (event) => reviewStatuses[`${scenario.id}:${event.id}`] ?? event.status,
  )

  return {
    totalKwh,
    deltaPercent: scenario.school.delta,
    carbonKg: roundTo(totalKwh * CARBON_FACTOR_KG_PER_KWH, 1),
    series,
    distribution: scenario.school.distribution,
    events: {
      total: scenario.school.events.length,
      high: scenario.school.events.filter((event) => event.severity === '高').length,
      confirmed: statuses.filter((status) => status === '已确认').length,
      follow: statuses.filter((status) => status === '需跟进').length,
      open: statuses.filter(
        (status) => status === '待复核' || status === '观察中',
      ).length,
    },
    activities: scenario.school.activities.map((activity) => ({
      ...activity,
      changePercent: roundPercent(
        ((activity.after - activity.before) / activity.before) * 100,
      ),
    })),
  }
}
