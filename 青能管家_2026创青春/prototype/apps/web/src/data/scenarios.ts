import type {
  ActivityEffect,
  AnomalyEvent,
  Scenario,
  SchoolTrendPoint,
  SuggestedTask,
  TrendPoint,
} from './types'

const round = (value: number, digits = 1) => Number(value.toFixed(digits))

// 7号学生宿舍楼北楼 7N-S12 真实基线与任务周日度趋势 (2026-03-16 ~ 03-22)
const weekLabels = ['周一', '周二', '周三', '周四', '周五', '周六', '周日']
const weekBase7N12 = [1.88, 1.95, 2.07, 1.91, 2.02, 2.38, 2.32] // 7N-S12 本寝用电 (kWh)
const floorAvgBase = [1.82, 1.86, 1.94, 1.88, 1.96, 2.28, 2.24] // 3层同层寝室均值 (kWh)

function makeStudentWeek(scale: number, deltaOffset = 0): TrendPoint[] {
  return weekLabels.map((label, index) => ({
    label,
    用电: round(Math.max(0.6, (weekBase7N12[index] + (index === 2 ? deltaOffset : 0)) * scale)),
    同层均值: round(floorAvgBase[index] * Math.max(0.95, scale - 0.03)),
  }))
}

function makeStudentMonth(scale: number, taskDelta = -0.06): TrendPoint[] {
  // 3周真实仿真周期：第1周基线周(14.8kWh), 第2周任务周(14.1kWh), 第3周跟踪周(14.3kWh), 本月预估
  return [
    { label: '第1周·基线', 用电: round(14.82 * scale), 同层均值: round(14.65 * scale) },
    { label: '第2周·任务', 用电: round((14.12 + taskDelta) * scale), 同层均值: round(14.38 * scale) },
    { label: '第3周·跟踪', 用电: round(14.35 * scale), 同层均值: round(14.50 * scale) },
    { label: '本周·当前', 用电: round((14.12 + taskDelta) * scale), 同层均值: round(14.38 * scale) },
  ]
}

// 7号楼北楼（36间六人寝）典型工作日 24 小时整点负荷走势（W）
// 特征：06:30供电、07:30早峰、08:30-12:00上课低谷、12:40午峰、19:20-21:00晚自习低谷、21:20-23:00返寝晚峰、23:00归零
const hourlyLabels = [
  '00:00', '02:00', '04:00', '06:00', '07:00', '08:00',
  '10:00', '12:00', '13:00', '15:00', '17:00', '18:30',
  '20:00', '21:30', '22:15', '22:45', '23:00',
]
// 7号楼北楼 36间寝室总负荷 (W)
const schoolTotalPowers = [
  0, 0, 0, 0, 480, 2650,
  720, 1680, 2850, 890, 2200, 3100,
  1050, 7800, 10520, 8900, 0,
]

function makeSchoolTrend(scale: number, eveningSpike = 0): SchoolTrendPoint[] {
  return hourlyLabels.map((label, index) => {
    const isNight = label === '00:00' || label === '02:00' || label === '04:00' || label === '06:00' || label === '23:00'
    const total = isNight ? 0 : Math.round((schoolTotalPowers[index] + (index >= 13 ? eveningSpike : 0)) * scale)
    return {
      label,
      '7号楼北楼': total,
      '1层': Math.round(total * 0.16),
      '2层': Math.round(total * 0.17),
      '3层': Math.round(total * 0.18),
      '4层': Math.round(total * 0.16),
      '5层': Math.round(total * 0.17),
      '6层': Math.round(total * 0.16),
    }
  })
}

const taskSet: SuggestedTask[] = [
  {
    id: 'light',
    title: '离寝时完成「三秒回望」',
    detail: '离开宿舍前往教室或晚自习前，随手关闭主灯与排插总控。',
    saving: '预计少用 0.05 kWh',
    points: 10,
  },
  {
    id: 'standby',
    title: '睡前拔掉闲置充电器与插排',
    detail: '手机充饱后及时断开，避免充电头与桌面设备夜间空载微耗。',
    saving: '预计少用 0.03 kWh',
    points: 12,
  },
  {
    id: 'pc-sleep',
    title: '离开座位时将电脑置于休眠',
    detail: '合上笔记本或锁定屏幕，减少无人在寝时的无效高功耗运转。',
    saving: '预计少用 0.08 kWh',
    points: 15,
  },
]

const activitySet: ActivityEffect[] = [
  {
    id: 'dorm-challenge-w2',
    name: '寝室低碳挑战周（第2周）',
    period: '2026-03-16 — 03-22',
    participants: 108,
    before: 14.82,
    after: 14.12,
    note: '7号楼北楼 18 间参与寝室（108人），平均改善 4.09%；不代表确定因果。',
  },
  {
    id: 'light-off-action',
    name: '离寝随手关灯专项行动',
    period: '2026-03-16 — 03-22',
    participants: 108,
    before: 1.82,
    after: 1.74,
    note: '晚自习离寝忘关灯发生率由 22% 降至 5.5%，改善幅度自然轻微。',
  },
  {
    id: 'floor-habit-track',
    name: '第3周习惯巩固跟踪',
    period: '2026-03-23 — 03-29',
    participants: 108,
    before: 14.82,
    after: 14.35,
    note: '任务结束后跟踪 7 天，参与组仍保留约 3.2% 的日常习惯改善。',
  },
]

type ScenarioMode =
  | 'normal'
  | 'study-light'
  | 'evening-high'
  | 'surge-power-cut'
  | 'task-improvement'
  | 'data-quality'

function makeEvents(mode: ScenarioMode): AnomalyEvent[] {
  const eventMap: Record<ScenarioMode, AnomalyEvent> = {
    normal: {
      id: 'event-primary',
      title: '用电处于历史合理区间',
      location: '7号学生宿舍楼北楼 · 3层 · 7N-S12',
      time: '今日 22:30',
      severity: '低',
      status: '观察中',
      value: '2.07 kWh/寝',
      baseline: '历史工作日基线 2.12 kWh/寝',
      explanation: '当前宿舍作息与用能符合常态规律，晚自习离寝关灯良好，系统未触发异常。',
      evidence: ['晚自习时段负荷正常回落', '23:00 断电归零', '数据完整率 100%'],
    },
    'study-light': {
      id: 'event-primary',
      title: '晚自习离寝照明未关闭',
      location: '7号学生宿舍楼北楼 · 3层 · 7N-S12',
      time: '今日 20:45',
      severity: '低',
      status: '观察中',
      value: '持续照明 35 W',
      baseline: '基线期同时段 5 W',
      explanation: '19:20—20:45 晚自习时段宿舍存在持续照明负荷，建议离寝上自习前关闭主灯。',
      evidence: ['晚自习时段连续 85 分钟偏高', '较历史同期多 0.045 kWh', '属于低碳提示，非安全告警'],
    },
    'evening-high': {
      id: 'event-primary',
      title: '晚间用电持续高于历史基线',
      location: '7号学生宿舍楼北楼 · 5层 · 7N-S29',
      time: '今日 22:20',
      severity: '中',
      status: '待复核',
      value: '峰值功率 680 W',
      baseline: '历史同时段均值 360 W',
      explanation: '21:30—22:30 负荷明显偏高，可能为多台电脑高负载运行或并发充电，请寝室自查设备。',
      evidence: ['连续 4 个 15min 时段高于基线 85%', '宿舍含 2 台台式机', '不推断具体电器违规'],
    },
    'surge-power-cut': {
      id: 'event-primary',
      title: '瞬时高负荷并伴随断电待核查',
      location: '7号学生宿舍楼北楼 · 2层 · 7N-S08',
      time: '今日 18:20',
      severity: '高',
      status: '待复核',
      value: '18:15 突增至 1250 W 随后归零',
      baseline: '常态负荷 120 W',
      explanation: '短时出现大幅功率跃升后回路跳闸归零，系统记录断电事件，供学校人工现场复核。',
      evidence: ['瞬时尖峰超过宿舍限额', '随后持续读数为 0（断电）', '不替代空开保护，仅作复核线索'],
    },
    'task-improvement': {
      id: 'event-primary',
      title: '本周相对自身基线有所改善',
      location: '7号学生宿舍楼北楼 · 3层 · 7N-S12',
      time: '本周汇总',
      severity: '低',
      status: '观察中',
      value: '本周日均 1.91 kWh',
      baseline: '基线周日均 2.05 kWh',
      explanation: '第 2 周较基线周日均用电下降 6.8%，系统记录自然改善，获得行动积分。',
      evidence: ['连续 7 天数据完整有效', '与自身第 1 周基线对比', '同类型宿舍仅作辅助参考'],
    },
    'data-quality': {
      id: 'event-primary',
      title: '表计采集数据出现不连续跳变',
      location: '7号学生宿舍楼北楼 · 6层 · 表计 7N-31',
      time: '今日 14:30',
      severity: '中',
      status: '待复核',
      value: '读数发生 0 与跳变',
      baseline: '相邻回路平稳',
      explanation: '14:15—14:30 通信采集链路异常，该时段数据已暂停参与低碳积分与成效计算。',
      evidence: ['采集完整率降至 78%', '相邻分表无同步波动', '原始层已标记 suspected_spike/zero'],
    },
  }

  return [
    eventMap[mode],
    {
      id: 'event-secondary',
      title: '晨间起床时段正常回升',
      location: '7号学生宿舍楼北楼 · 1层 · 7N-S06',
      time: '今日 07:45',
      severity: '低',
      status: '已确认',
      value: '峰值 320 W',
      baseline: '历史同时段 310 W',
      explanation: '与 07:30—08:30 起床洗漱照明时段吻合，属于正常生活负荷。',
      evidence: ['持续 30 分钟后回落', '上课时段已归于低谷', '近 7 日规律一致'],
    },
    {
      id: 'event-tertiary',
      title: '晚间返寝主峰负荷平稳',
      location: '7号学生宿舍楼北楼 · 4层 · 7N-S23',
      time: '今日 22:15',
      severity: '低',
      status: '观察中',
      value: '峰值 480 W',
      baseline: '历史同时段 490 W',
      explanation: '该宿舍晚间多台笔记本正常自习，功率处于合理生活区间。',
      evidence: ['符合 6 人间正常学习用电', '23:00 准时断电归零', '数据完整率 100%'],
    },
  ]
}

type ScenarioConfig = {
  id: string
  name: string
  shortName: string
  description: string
  marker: string
  scale: number
  studentDeltaOffset?: number
  eveningSpike?: number
  today: number
  target: number
  delta: number
  anomalyTitle: string
  anomalyPeriod: string
  anomalyChange: string
  anomalySeverity: '需留意' | '可解释' | '正常'
  anomalyExplanation: string
  confidence: number
  signals: string[]
  schoolDelta: number
  intensity: number
  peak: string
  mode: ScenarioMode
}

function createScenario(config: ScenarioConfig): Scenario {
  // 7号楼北楼 1~6 层各层日电量分布 (kWh)
  const distributionBase = [
    { name: '1层 (6寝)', value: 7.4, change: -1.2 },
    { name: '2层 (6寝)', value: 7.8, change: 0.8 },
    { name: '3层 (6寝)', value: 8.2, change: -2.4 },
    { name: '4层 (6寝)', value: 7.5, change: 1.1 },
    { name: '5层 (6寝)', value: 8.1, change: 2.3 },
    { name: '6层 (6寝)', value: 7.3, change: -0.9 },
  ]
  const totalKwh = round(46.3 * config.scale + (config.eveningSpike ? config.eveningSpike * 0.002 : 0), 1)

  return {
    id: config.id,
    name: config.name,
    shortName: config.shortName,
    description: config.description,
    marker: config.marker,
    student: {
      today: config.today,
      target: config.target,
      delta: config.delta,
      carbon: round(config.today * 0.4471, 2),
      points: config.id === 'task-improvement' ? 452 : config.id === 'study-light' ? 368 : 386,
      level: config.id === 'task-improvement' ? 4 : 3,
      streak: config.id === 'surge-power-cut' ? 5 : 8,
      weekTrend: makeStudentWeek(config.scale, config.studentDeltaOffset ?? 0),
      monthTrend: makeStudentMonth(config.scale, config.id === 'task-improvement' ? -0.7 : 0),
      anomaly: {
        title: config.anomalyTitle,
        period: config.anomalyPeriod,
        change: config.anomalyChange,
        severity: config.anomalySeverity,
        explanation: config.anomalyExplanation,
        confidence: config.confidence,
        signals: config.signals,
      },
      tasks: taskSet,
    },
    school: {
      total: totalKwh,
      delta: config.schoolDelta,
      intensity: config.intensity,
      peak: config.peak,
      alerts: config.mode === 'data-quality' ? 5 : config.mode === 'normal' ? 2 : 4,
      carbon: round(totalKwh * 0.4471, 1),
      trend: makeSchoolTrend(config.scale, config.eveningSpike),
      distribution: distributionBase.map((item) => ({
        ...item,
        value: round(item.value * config.scale, 1),
      })),
      events: makeEvents(config.mode),
      activities: activitySet,
    },
  }
}

export const scenarios: Scenario[] = [
  createScenario({
    id: 'normal',
    name: '正常教学日',
    shortName: '正常日',
    description: '符合正常作息与基线规律，早间小峰、上课低谷、午间回升、晚自习离寝低谷、21:20返寝主峰与23:00断电。',
    marker: '基线',
    scale: 1,
    today: 2.07,
    target: 2.12,
    delta: -2.4,
    anomalyTitle: '今日用电处于合理区间',
    anomalyPeriod: '全天',
    anomalyChange: '较自身基线低 2.4%',
    anomalySeverity: '正常',
    anomalyExplanation: '今日作息与用能符合该宿舍常态规律，晚自习离寝关灯良好，系统未触发异常。',
    confidence: 92,
    signals: ['晚自习时段负荷正常回落', '23:00 准时断电归零', '数据完整率 99.99%'],
    schoolDelta: -1.8,
    intensity: 0.042,
    peak: '22:15',
    mode: 'normal',
  }),
  createScenario({
    id: 'study-light',
    name: '晚自习离寝未关灯',
    shortName: '自习未关灯',
    description: '19:20—21:00 一年级学生集体晚自习离寝后照明未关闭，形成小幅持续空耗，提供可解释轻提醒。',
    marker: '轻提醒',
    scale: 1.05,
    studentDeltaOffset: 0.05,
    today: 2.12,
    target: 2.07,
    delta: 2.4,
    anomalyTitle: '晚自习时段照明未关闭',
    anomalyPeriod: '19:20—20:45',
    anomalyChange: '较自习基线多 0.045 kWh',
    anomalySeverity: '需留意',
    anomalyExplanation: '检测到 19:20—20:45 晚自习时段存在持续 35W 照明负荷；建议离寝前往教室时随手关灯。',
    confidence: 89,
    signals: ['晚自习时段持续 85 分钟偏高', '宿舍常态自习负荷为 5W', '未推断具体人员行为'],
    schoolDelta: 1.2,
    intensity: 0.044,
    peak: '22:15',
    mode: 'study-light',
  }),
  createScenario({
    id: 'evening-high',
    name: '晚间持续高负荷',
    shortName: '晚间高负荷',
    description: '21:30—22:30 晚间多台电脑高负荷运行与集中充电并发，持续高于历史基线，提示学生自查设备。',
    marker: '需自查',
    scale: 1.18,
    studentDeltaOffset: 0.8,
    eveningSpike: 1500,
    today: 2.87,
    target: 2.12,
    delta: 35.4,
    anomalyTitle: '晚间用电持续高于历史基线',
    anomalyPeriod: '21:30—22:30',
    anomalyChange: '峰值功率达 680 W（高出 85%）',
    anomalySeverity: '需留意',
    anomalyExplanation: '晚间返寝时段用电负荷持续偏高，可能为多台电脑运行高负载任务或设备并发充电，建议自查用电设备。',
    confidence: 86,
    signals: ['连续 4 个 15min 时段高于基线', '22:15 达到峰值 680W', '不武断定性违规电器'],
    schoolDelta: 8.5,
    intensity: 0.049,
    peak: '22:15',
    mode: 'evening-high',
  }),
  createScenario({
    id: 'surge-power-cut',
    name: '瞬时高负荷并断电待核查',
    shortName: '断电待核查',
    description: '短时出现功率大幅跃升后回路跳闸归零，系统记录异常断电线索供学校管理员现场复核。',
    marker: '需复核',
    scale: 0.92,
    studentDeltaOffset: -0.67,
    today: 1.40,
    target: 2.07,
    delta: -32.4,
    anomalyTitle: '疑似瞬时高负荷伴随跳闸断电',
    anomalyPeriod: '18:15—19:30',
    anomalyChange: '18:15 突增至 1250W 随后归零',
    anomalySeverity: '需留意',
    anomalyExplanation: '短时出现功率突增后回路断电归零，系统保留异常线索，供管理人员人工现场复核；系统不替代空开保护。',
    confidence: 94,
    signals: ['18:15 瞬时负荷突跃超限', '随后持续 75 分钟读数为 0', '等待宿管老师人工合闸与核实'],
    schoolDelta: -4.2,
    intensity: 0.038,
    peak: '18:15',
    mode: 'surge-power-cut',
  }),
  createScenario({
    id: 'task-improvement',
    name: '低碳任务前后变化',
    shortName: '任务改善',
    description: '第 1 周基线期与第 2 周任务期前后对比，展示行为反馈带来的轻微自然改善、积分增加与等级成长。',
    marker: '行动反馈',
    scale: 0.93,
    studentDeltaOffset: -0.16,
    today: 1.91,
    target: 2.05,
    delta: -6.8,
    anomalyTitle: '本周相对自身基线平稳改善',
    anomalyPeriod: '本周汇总',
    anomalyChange: '第 2 周较基线周日均下降 6.8%',
    anomalySeverity: '正常',
    anomalyExplanation: '通过离寝随手关灯与睡前拔插头，本周日均用电由 2.05 kWh 降至 1.91 kWh；系统记录自然改善。',
    confidence: 84,
    signals: ['连续 7 天数据完整有效', '与自身第 1 周基线对比', '同类型宿舍仅作辅助参考'],
    schoolDelta: -4.1,
    intensity: 0.039,
    peak: '22:10',
    mode: 'task-improvement',
  }),
  createScenario({
    id: 'data-quality',
    name: '数据质量异常',
    shortName: '数据异常',
    description: '表计通信采集缺失与跳变场景，展示系统对脏数据的清洗标记与暂停计分机制。',
    marker: '质量标记',
    scale: 0.98,
    today: 1.95,
    target: 2.05,
    delta: -4.9,
    anomalyTitle: '表计采集数据出现不连续跳变',
    anomalyPeriod: '14:15—14:30',
    anomalyChange: '该时段采集完整率 78%',
    anomalySeverity: '需留意',
    anomalyExplanation: '14:15—14:30 读数发生非物理跳变与零值，更接近采集或网络延迟；已自动标记并暂停计入低碳积分。',
    confidence: 93,
    signals: ['出现瞬时零值与突变', '相邻回路无同步波动', '已隔离等待采集链路恢复'],
    schoolDelta: 0,
    intensity: 0.041,
    peak: '数据待核',
    mode: 'data-quality',
  }),
]

export const buildingKeys = [
  '7号楼北楼',
  '1层',
  '2层',
  '3层',
  '4层',
  '5层',
  '6层',
] as const

export type BuildingKey = (typeof buildingKeys)[number]

export function findScenario(id: string): Scenario {
  return scenarios.find((item) => item.id === id) ?? scenarios[0]
}
