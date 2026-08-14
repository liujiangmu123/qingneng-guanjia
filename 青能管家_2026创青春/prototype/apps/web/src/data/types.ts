export type TrendPoint = {
  label: string
  用电: number
  自身基线?: number
  同层均值: number
}

export type SchoolTrendPoint = {
  label: string
  '7号楼北楼': number
  '1层': number
  '2层': number
  '3层': number
  '4层': number
  '5层': number
  '6层': number
}

export type SuggestedTask = {
  id: string
  title: string
  detail: string
  saving: string
  points: number
}

export type AnomalyEvent = {
  id: string
  title: string
  location: string
  time: string
  severity: '高' | '中' | '低'
  status: '待复核' | '观察中' | '已确认' | '需跟进'
  value: string
  baseline: string
  explanation: string
  evidence: string[]
}

export type ActivityEffect = {
  id: string
  name: string
  period: string
  participants: number
  before: number
  after: number
  note: string
}

export type DayCurvePoint = {
  time: string
  slot: number
  power: number
  occupancy: number
}

export type SeriesPoint = {
  label: string
  用电: number
}

export type DemoClock = {
  date: string
  dateText: string
  weekday: string
  updatedTo: string
}

export type Scenario = {
  id: string
  audience: 'both' | 'school'
  name: string
  shortName: string
  description: string
  marker: string
  clock: DemoClock
  focusDorm: {
    id: string
    floor: number
    room: string
    label: string
    typeLabel: string
  }
  student: {
    today: number
    baseline: number
    delta: number
    carbon: number
    points: number
    level: number
    streak: number
    peakTime: string
    peakPower: number
    weekTrend: TrendPoint[]
    monthTrend: TrendPoint[]
    dayCurve: DayCurvePoint[]
    anomaly: {
      title: string
      period: string
      change: string
      severity: '需留意' | '可解释' | '正常'
      explanation: string
      confidence: number
      signals: string[]
    }
    tasks: SuggestedTask[]
  }
  school: {
    total: number
    avgDorm: number
    delta: number
    completeness: number
    peak: string
    alerts: number
    pendingReview: number
    carbon: number
    trend: SchoolTrendPoint[]
    distribution: Array<{
      name: string
      value: number
      change: number
    }>
    weekSeries: SeriesPoint[]
    monthSeries: SeriesPoint[]
    events: AnomalyEvent[]
    activities: ActivityEffect[]
  }
}

export type ReviewStatus = '待复核' | '观察中' | '已确认' | '需跟进'
