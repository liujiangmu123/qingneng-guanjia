import type {
  ActivityEffect,
  AnomalyEvent,
  Scenario,
  SchoolTrendPoint,
  SuggestedTask,
  TrendPoint,
} from './types'

const round = (value: number, digits = 1) => Number(value.toFixed(digits))

const weekLabels = ['周一', '周二', '周三', '周四', '周五', '周六', '今天']
const weekBase = [3.8, 4.1, 3.6, 4.5, 4.2, 3.3, 3.7]
const floorBase = [4.4, 4.3, 4.2, 4.5, 4.4, 4.0, 4.1]

function makeStudentWeek(scale: number, spike = 0): TrendPoint[] {
  return weekLabels.map((label, index) => ({
    label,
    用电: round((weekBase[index] + (index === 6 ? spike : 0)) * scale),
    同层均值: round(floorBase[index] * Math.max(0.96, scale - 0.04)),
  }))
}

function makeStudentMonth(scale: number, spike = 0): TrendPoint[] {
  return ['第1周', '第2周', '第3周', '本周'].map((label, index) => ({
    label,
    用电: round(([27.2, 25.8, 28.4, 26.1][index] + (index === 3 ? spike : 0)) * scale),
    同层均值: round([29.6, 28.9, 29.2, 28.4][index] * Math.max(0.96, scale - 0.03)),
  }))
}

const schoolLabels = ['06:00', '09:00', '12:00', '15:00', '18:00', '21:00']
const schoolBase = [980, 720, 630, 760, 1480, 1860]

function makeSchoolTrend(scale: number, lateSpike = 0): SchoolTrendPoint[] {
  return schoolLabels.map((label, index) => {
    const total = (schoolBase[index] + (index === 5 ? lateSpike : 0)) * scale
    return {
      label,
      宿舍区: Math.round(total),
      一号宿舍: Math.round(total * 0.22),
      二号宿舍: Math.round(total * 0.2),
      三号宿舍: Math.round(total * 0.21),
      四号宿舍: Math.round(total * 0.19),
      五号宿舍: Math.round(total * 0.18),
    }
  })
}

const taskSet: SuggestedTask[] = [
  {
    id: 'standby',
    title: '睡前关闭插排总开关',
    detail: '路由器可保留，其余充电器与桌面设备断电。',
    saving: '预计少用 0.18 kWh',
    points: 12,
  },
  {
    id: 'air-conditioner',
    title: '按学校建议合理设置空调',
    detail: '关好门窗，避免制冷或采暖能量持续流失。',
    saving: '节能效果需结合季节验证',
    points: 18,
  },
  {
    id: 'light',
    title: '离寝时完成「三秒回望」',
    detail: '检查照明、风扇与电脑是否已关闭。',
    saving: '减少一次长时空耗',
    points: 10,
  },
]

const activitySet: ActivityEffect[] = [
  {
    id: 'quiet-hour',
    name: '宿舍低碳挑战周',
    period: '仿真周期 · 第 1 周',
    participants: 1200,
    before: 24.8,
    after: 21.6,
    note: '仿真比较同星期、同温度区间的宿舍晚间用电；不代表真实活动成效。',
  },
  {
    id: 'last-one',
    name: '睡前断待机行动',
    period: '仿真周期 · 第 2 周',
    participants: 800,
    before: 18.2,
    after: 16.9,
    note: '仿真展示睡前时段的宿舍用电变化，正式结果需真实试点核验。',
  },
  {
    id: 'floor-challenge',
    name: '低碳楼层挑战',
    period: '仿真周期 · 第 3 周',
    participants: 2000,
    before: 26.4,
    after: 23.8,
    note: '结果仅反映仿真条件下的相关变化，不代表因果证明。',
  },
]

type ScenarioMode =
  | 'normal'
  | 'evening'
  | 'late-night'
  | 'improving'
  | 'challenge'
  | 'data-quality'

function makeEvents(mode: ScenarioMode): AnomalyEvent[] {
  const eventMap: Record<ScenarioMode, AnomalyEvent> = {
    normal: {
      id: 'event-primary',
      title: '用电处于历史合理区间',
      location: '一号宿舍 · 5 层',
      time: '今日 21:40',
      severity: '低',
      status: '观察中',
      value: '4.0 kWh/寝',
      baseline: '历史同时段 4.2 kWh/寝',
      explanation: '当前楼层用电与自身历史同时段接近，无需额外处置。',
      evidence: ['近 4 周同星期基线稳定', '数据完整率 99.6%', '未达到提醒持续条件'],
    },
    evening: {
      id: 'event-primary',
      title: '晚间持续高于历史基线',
      location: '二号宿舍 · 6 层',
      time: '今日 22:12',
      severity: '中',
      status: '待复核',
      value: '5.8 kWh/寝',
      baseline: '历史同时段 4.1 kWh/寝',
      explanation: '该楼层晚间用电持续偏高，建议先由宿舍自查长时间运行设备。',
      evidence: ['连续 45 分钟高于基线', '数据完整率 99.2%', '未推断具体电器或人员状态'],
    },
    'late-night': {
      id: 'event-primary',
      title: '深夜用电未按历史规律回落',
      location: '三号宿舍 · 4 层',
      time: '今日 00:36',
      severity: '高',
      status: '待复核',
      value: '4.9 kWh/寝',
      baseline: '历史同时段 2.6 kWh/寝',
      explanation: '当前用能明显高于该楼层历史同时段，仅作为人工复核线索。',
      evidence: ['持续 72 分钟高于基线', '相邻时段数据连续', '不判断宿舍是否有人'],
    },
    improving: {
      id: 'event-primary',
      title: '本周相对自身基线有所改善',
      location: '四号宿舍 · 2 层',
      time: '本周汇总',
      severity: '低',
      status: '观察中',
      value: '22.7 kWh/寝',
      baseline: '历史周基线 26.1 kWh/寝',
      explanation: '该楼层本周用电低于自身历史基线，可作为后续观察和积分依据。',
      evidence: ['有效数据覆盖 7 天', '较自身基线下降 13.0%', '不将相关变化直接归因于单一行为'],
    },
    challenge: {
      id: 'event-primary',
      title: '挑战周参与楼层保持改善',
      location: '五号宿舍 · 3—5 层',
      time: '今日 21:12',
      severity: '低',
      status: '观察中',
      value: '23.8 kWh/寝',
      baseline: '活动前 26.4 kWh/寝',
      explanation: '仿真活动期低于活动前基线，但不能据此证明真实节能效果。',
      evidence: ['使用固定基线期', '仅纳入完整数据样本', '参与人数与结果均为仿真值'],
    },
    'data-quality': {
      id: 'event-primary',
      title: '宿舍表计读数出现不连续跳变',
      location: '二号宿舍 · 表计 02',
      time: '今日 14:20',
      severity: '高',
      status: '待复核',
      value: '0 → 9.2 kW',
      baseline: '相邻表计变化平稳',
      explanation: '更接近采集或通信异常，不宜据此下发节能建议。',
      evidence: ['8 分钟内出现 4 次零值', '相邻分表未同步变化', '数据完整率降至 76%'],
    },
  }

  return [
    eventMap[mode],
    {
      id: 'event-secondary',
      title: '起床时段出现短时高峰',
      location: '一号宿舍 · 3 层',
      time: '今日 07:24',
      severity: '低',
      status: '观察中',
      value: '4.7 kWh/寝',
      baseline: '历史同时段 4.2 kWh/寝',
      explanation: '与常见起床时段重合，当前持续时间仍在可解释范围。',
      evidence: ['持续 16 分钟后回落', '与历史时段走势接近', '近 7 日出现 2 次'],
    },
    {
      id: 'event-tertiary',
      title: '晚间用电连续偏高',
      location: '四号宿舍 · 7 层',
      time: '昨日 23:48',
      severity: '中',
      status: '待复核',
      value: '5.6 kWh/寝',
      baseline: '历史同时段 3.9 kWh/寝',
      explanation: '该楼层用电持续高于历史规律，建议学生自查并由管理员按流程复核。',
      evidence: ['持续 96 分钟', '数据完整率 98.8%', '次日 01:24 后恢复'],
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
  studentSpike?: number
  lateSpike?: number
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
  const distributionBase = [
    { name: '一号宿舍', value: 2520, change: -1.8 },
    { name: '二号宿舍', value: 2280, change: 2.2 },
    { name: '三号宿舍', value: 2410, change: 0.6 },
    { name: '四号宿舍', value: 2160, change: -2.1 },
    { name: '五号宿舍', value: 1980, change: -1.4 },
  ]
  const total = Math.round(11350 * config.scale + (config.lateSpike ?? 0) * 0.8)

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
      points: config.id === 'challenge' ? 472 : 386,
      level: config.id === 'challenge' ? 4 : 3,
      streak: config.id === 'late-night' ? 4 : 9,
      weekTrend: makeStudentWeek(config.scale, config.studentSpike),
      monthTrend: makeStudentMonth(config.scale, (config.studentSpike ?? 0) * 4.2),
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
      total,
      delta: config.schoolDelta,
      intensity: config.intensity,
      peak: config.peak,
      alerts: config.mode === 'data-quality' ? 7 : config.mode === 'normal' ? 3 : 5,
      carbon: round(total * 0.0004471, 1),
      trend: makeSchoolTrend(config.scale, config.lateSpike),
      distribution: distributionBase.map((item) => ({
        ...item,
        value: Math.round(item.value * config.scale),
      })),
      events: makeEvents(config.mode),
      activities: activitySet,
    },
  }
}

export const scenarios: Scenario[] = [
  createScenario({
    id: 'normal',
    name: '正常宿舍',
    shortName: '正常',
    description: '符合一般宿舍日常用能规律，用于展示历史基线与正常状态。',
    marker: '基线',
    scale: 1,
    today: 3.7,
    target: 4.2,
    delta: -8.4,
    anomalyTitle: '今日用电处于合理区间',
    anomalyPeriod: '全天',
    anomalyChange: '较自身基线低 8.4%',
    anomalySeverity: '正常',
    anomalyExplanation: '今日用电与本宿舍历史规律接近，系统未触发异常提醒。',
    confidence: 91,
    signals: ['历史同时段基线稳定', '数据完整率 99.6%', '未达到持续提醒条件'],
    schoolDelta: -2.6,
    intensity: 0.084,
    peak: '21:10',
    mode: 'normal',
  }),
  createScenario({
    id: 'evening-high',
    name: '晚间持续高负荷',
    shortName: '晚间高负荷',
    description: '晚间用电持续高于宿舍历史同时段基线，触发可解释提醒。',
    marker: '需自查',
    scale: 1.16,
    studentSpike: 0.8,
    today: 5.6,
    target: 4.6,
    delta: 21.7,
    anomalyTitle: '晚间用电持续高于历史基线',
    anomalyPeriod: '21:35—22:20',
    anomalyChange: '较同时段基线多 0.93 kWh',
    anomalySeverity: '需留意',
    anomalyExplanation: '该时段用电持续偏高，请检查是否存在长时间运行设备；系统不判断具体电器。',
    confidence: 86,
    signals: ['连续 45 分钟高于基线', '用电曲线保持连续', '未使用门禁或人员状态数据'],
    schoolDelta: 9.8,
    intensity: 0.099,
    peak: '22:05',
    mode: 'evening',
  }),
  createScenario({
    id: 'late-night',
    name: '深夜异常持续负荷',
    shortName: '深夜异常',
    description: '深夜用电没有按历史规律回落，形成风险提示与人工复核线索。',
    marker: '需复核',
    scale: 1.14,
    studentSpike: 1.15,
    lateSpike: 420,
    today: 5.8,
    target: 4.5,
    delta: 28.9,
    anomalyTitle: '深夜用电明显高于历史同时段',
    anomalyPeriod: '23:40—00:52',
    anomalyChange: '较同时段基线多 1.12 kWh',
    anomalySeverity: '需留意',
    anomalyExplanation: '当前用能水平明显高于本宿舍历史同时段基线，请检查是否存在长时间运行设备。',
    confidence: 88,
    signals: ['持续 72 分钟高于基线', '数据完整率 99.1%', '不判断人员是否在寝'],
    schoolDelta: 10.4,
    intensity: 0.102,
    peak: '00:10',
    mode: 'late-night',
  }),
  createScenario({
    id: 'improving',
    name: '节能改善',
    shortName: '改善',
    description: '模拟前后两周用能变化，展示改善评价、积分与低碳等级更新。',
    marker: '行动反馈',
    scale: 0.88,
    today: 3.2,
    target: 3.8,
    delta: -15.8,
    anomalyTitle: '本周相对自身基线有所改善',
    anomalyPeriod: '本周',
    anomalyChange: '较历史周基线少 3.4 kWh',
    anomalySeverity: '正常',
    anomalyExplanation: '本周用电低于自身历史合理基线，系统记录改善；不将变化直接归因于某一行为。',
    confidence: 82,
    signals: ['连续 7 天数据完整', '与自身历史基线比较', '同类型宿舍仅作辅助参考'],
    schoolDelta: -8.2,
    intensity: 0.074,
    peak: '20:55',
    mode: 'improving',
  }),
  createScenario({
    id: 'challenge',
    name: '低碳挑战周',
    shortName: '挑战周',
    description: '模拟楼层挑战与行为任务带来的变化，结果不作真实节能成效声明。',
    marker: '行动反馈',
    scale: 0.91,
    today: 3.2,
    target: 3.8,
    delta: -14.8,
    anomalyTitle: '晚间基线保持在目标区间',
    anomalyPeriod: '22:30—23:30',
    anomalyChange: '较常态少 0.37 kWh',
    anomalySeverity: '正常',
    anomalyExplanation: '曲线呈现稳定下降，但这是挑战周仿真情境，不能单独证明由某一项行为造成。',
    confidence: 76,
    signals: ['晚间基线连续 5 日下降', '有效样本已排除缺失数据', '参与率仿真值为 68%'],
    schoolDelta: -9.6,
    intensity: 0.076,
    peak: '14:55',
    mode: 'challenge',
  }),
  createScenario({
    id: 'data-quality',
    name: '数据质量异常',
    shortName: '数据异常',
    description: '采集缺失与跳变场景，用于展示质量提示和人工复核边界。',
    marker: '需复核',
    scale: 0.98,
    studentSpike: 1.8,
    today: 4.9,
    target: 4.2,
    delta: 21.4,
    anomalyTitle: '读数发生不连续跳变',
    anomalyPeriod: '14:12—14:28',
    anomalyChange: '完整率仅 76%',
    anomalySeverity: '需留意',
    anomalyExplanation: '该时段更可能是采集异常，数值已暂停参与积分与建议计算，等待人工复核。',
    confidence: 93,
    signals: ['出现连续零值与瞬时跳变', '相邻回路没有同步变化', '该段已标记为不可用'],
    schoolDelta: 0,
    intensity: 0.082,
    peak: '数据待核',
    mode: 'data-quality',
  }),
]

export const buildingKeys = [
  '宿舍区',
  '一号宿舍',
  '二号宿舍',
  '三号宿舍',
  '四号宿舍',
  '五号宿舍',
] as const

export type BuildingKey = (typeof buildingKeys)[number]

export function findScenario(id: string): Scenario {
  return scenarios.find((item) => item.id === id) ?? scenarios[0]
}
