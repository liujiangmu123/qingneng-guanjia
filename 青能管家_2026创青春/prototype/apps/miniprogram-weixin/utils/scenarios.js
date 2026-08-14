/**
 * 确定性仿真场景数据。
 * 数值口径移植自 prototype/apps/mobile/src/data/scenarios.ts 与 project-facts.json 的 demoScenarios，
 * 全部为本地固定数据，未接入任何学校真实能源管理系统，禁止用于真实核算。
 */

/** 用电量 → 碳排放的教育性估算口径（甘肃省2023年电力平均二氧化碳排放因子）。 */
const CARBON_FACTOR_KG_PER_KWH = 0.4471;
const CARBON_FACTOR_SCOPE = '甘肃省2023年电力平均二氧化碳排放因子（估算口径）';

const SIMULATION_NOTICE = '原型仿真数据，未接入学校真实系统';

const SCENARIOS = [
  {
    key: 'normal',
    name: '正常宿舍',
    shortName: '正常',
    tagline: '用电处于自身历史合理区间',
    message: '用能处于该宿舍历史合理区间。',
    today: 3.6,
    baseline: 4.2,
    delta: -14,
    status: '运行正常',
    tone: 'positive',
    grade: 'A',
    gradeCaption: '低碳达人',
    points: 1260,
    carbon: 1.61,
    yoy: -5.2,
    selfDelta: -6.0,
    trend: [
      { label: '00', value: 0.22 },
      { label: '03', value: 0.38 },
      { label: '06', value: 0.41 },
      { label: '09', value: 0.54 },
      { label: '12', value: 0.65 },
      { label: '15', value: 0.58 },
      { label: '18', value: 0.49 },
      { label: '21', value: 0.33 },
    ],
    weekTrend: [
      { label: '一', value: 4.1 },
      { label: '二', value: 3.8 },
      { label: '三', value: 3.6 },
      { label: '四', value: 4.0 },
      { label: '五', value: 3.5 },
      { label: '六', value: 3.2 },
      { label: '日', value: 3.6 },
    ],
    monthTrend: [
      { label: '第1周', value: 27.8 },
      { label: '第2周', value: 26.4 },
      { label: '第3周', value: 25.9 },
      { label: '本周', value: 25.0 },
    ],
    categories: [
      { name: '深夜', value: 0.6, share: 17, color: '#4D9B79', hint: '00:00—06:00' },
      { name: '早间', value: 0.5, share: 14, color: '#8EBA62', hint: '06:00—09:00' },
      { name: '白天', value: 1.2, share: 33, color: '#E6B85C', hint: '09:00—18:00' },
      { name: '晚间', value: 1.3, share: 36, color: '#92A8A0', hint: '18:00—24:00' },
    ],
    conclusion: '本周用电缓慢下降，晚间时段的变化最明显。',
    reason: '最近 4 天均低于个人同类时段基线，且没有连续高负荷区间。',
    suggestion: '保持离开宿舍前检查照明、风扇与电脑是否关闭。',
    alertTime: '今天 21:40',
    alertTitle: '今日用电运行平稳',
    alertBody: '各时段均在仿真基线合理范围内，暂时不需要处理。',
    loop: null,
    extraRecords: [],
  },
  {
    key: 'evening-high',
    name: '晚间持续高负荷',
    shortName: '晚间高负荷',
    tagline: '晚间用电持续高于自身历史基线',
    message: '晚间用能持续高于历史同时段基线，建议检查长时间运行设备。',
    today: 6.8,
    baseline: 4.3,
    delta: 58,
    status: '需要关注',
    tone: 'warning',
    grade: 'C',
    gradeCaption: '改善空间大',
    points: 1088,
    carbon: 3.04,
    yoy: 18.3,
    selfDelta: 21.0,
    trend: [
      { label: '00', value: 0.25 },
      { label: '03', value: 0.42 },
      { label: '06', value: 0.55 },
      { label: '09', value: 0.78 },
      { label: '12', value: 1.1 },
      { label: '15', value: 1.42 },
      { label: '18', value: 1.35 },
      { label: '21', value: 0.93 },
    ],
    weekTrend: [
      { label: '一', value: 4.2 },
      { label: '二', value: 4.5 },
      { label: '三', value: 4.8 },
      { label: '四', value: 5.2 },
      { label: '五', value: 5.8 },
      { label: '六', value: 6.3 },
      { label: '日', value: 6.8 },
    ],
    monthTrend: [
      { label: '第1周', value: 27.1 },
      { label: '第2周', value: 29.3 },
      { label: '第3周', value: 32.8 },
      { label: '本周', value: 37.6 },
    ],
    categories: [
      { name: '深夜', value: 0.5, share: 7, color: '#D9854F', hint: '00:00—06:00' },
      { name: '早间', value: 0.8, share: 12, color: '#E6B85C', hint: '06:00—09:00' },
      { name: '白天', value: 1.5, share: 22, color: '#8EBA62', hint: '09:00—18:00' },
      { name: '晚间', value: 4.0, share: 59, color: '#92A8A0', hint: '18:00—24:00，持续偏高' },
    ],
    conclusion: '近 3 天用电连续上升，晚间时段贡献了主要增量。',
    reason: '18:00—24:00 的仿真用电持续高于自身基线，并非一次短暂波动。',
    suggestion: '检查是否存在长时间运行设备，并在不影响正常需求的前提下调整。',
    alertTime: '今天 20:35',
    alertTitle: '晚间用电持续偏高',
    alertBody: '仿真曲线连续 2 小时高于自身基线 40%，建议先自查并持续观察。',
    loop: null,
    extraRecords: [],
  },
  {
    key: 'late-night',
    name: '深夜异常持续负荷',
    shortName: '深夜异常',
    tagline: '深夜用电未按自身历史规律回落',
    message: '当前用能水平明显高于该宿舍历史同时段基线，请检查是否存在长时间运行设备。',
    today: 5.1,
    baseline: 4.2,
    delta: 21,
    status: '需人工复核',
    tone: 'warning',
    grade: 'B',
    gradeCaption: '节能进阶',
    points: 1165,
    carbon: 2.28,
    yoy: 9.6,
    selfDelta: 7.4,
    trend: [
      { label: '00', value: 0.2 },
      { label: '03', value: 0.36 },
      { label: '06', value: 0.43 },
      { label: '09', value: 0.61 },
      { label: '12', value: 0.72 },
      { label: '15', value: 0.83 },
      { label: '18', value: 1.02 },
      { label: '21', value: 0.93 },
    ],
    weekTrend: [
      { label: '一', value: 4.1 },
      { label: '二', value: 4.0 },
      { label: '三', value: 4.4 },
      { label: '四', value: 4.5 },
      { label: '五', value: 4.8 },
      { label: '六', value: 5.0 },
      { label: '日', value: 5.1 },
    ],
    monthTrend: [
      { label: '第1周', value: 27.4 },
      { label: '第2周', value: 28.0 },
      { label: '第3周', value: 29.7 },
      { label: '本周', value: 31.9 },
    ],
    categories: [
      { name: '深夜', value: 1.8, share: 35, color: '#D9854F', hint: '00:00—06:00，未按历史规律回落' },
      { name: '早间', value: 0.7, share: 14, color: '#4D9B79', hint: '06:00—09:00' },
      { name: '白天', value: 1.2, share: 24, color: '#8EBA62', hint: '09:00—18:00' },
      { name: '晚间', value: 1.4, share: 27, color: '#92A8A0', hint: '18:00—24:00' },
    ],
    conclusion: '总量只略有上升，但深夜持续负荷更值得优先检查。',
    reason: '仿真数据在 00:00 后仍明显高于本宿舍历史同时段，系统不推断具体电器。',
    suggestion: '检查是否存在长时间运行设备；确认属于正常需求时可标记为已知情况。',
    alertTime: '今天 00:25',
    alertTitle: '发现深夜持续负荷',
    alertBody: '这是基于历史基线的仿真提示，只提供人工复核线索。',
    loop: null,
    extraRecords: [],
  },
  {
    key: 'improving',
    name: '节能改善',
    shortName: '改善',
    tagline: '本周相对自身历史基线有所改善',
    message: '本周相对自身合理基线改善，获得低碳积分。',
    today: 2.7,
    baseline: 4.2,
    delta: -36,
    status: '改善中',
    tone: 'positive',
    grade: 'A+',
    gradeCaption: '低碳进步者',
    points: 1428,
    carbon: 1.21,
    yoy: -12.4,
    selfDelta: -13.0,
    trend: [
      { label: '00', value: 0.18 },
      { label: '03', value: 0.25 },
      { label: '06', value: 0.3 },
      { label: '09', value: 0.42 },
      { label: '12', value: 0.48 },
      { label: '15', value: 0.45 },
      { label: '18', value: 0.37 },
      { label: '21', value: 0.25 },
    ],
    weekTrend: [
      { label: '一', value: 3.8 },
      { label: '二', value: 3.6 },
      { label: '三', value: 3.3 },
      { label: '四', value: 3.2 },
      { label: '五', value: 3.0 },
      { label: '六', value: 2.9 },
      { label: '日', value: 2.7 },
    ],
    monthTrend: [
      { label: '第1周', value: 26.8 },
      { label: '第2周', value: 24.9 },
      { label: '第3周', value: 23.2 },
      { label: '本周', value: 21.5 },
    ],
    categories: [
      { name: '深夜', value: 0.3, share: 11, color: '#8EBA62', hint: '00:00—06:00' },
      { name: '早间', value: 0.4, share: 15, color: '#4D9B79', hint: '06:00—09:00' },
      { name: '白天', value: 0.8, share: 30, color: '#E6B85C', hint: '09:00—18:00' },
      { name: '晚间', value: 1.2, share: 44, color: '#92A8A0', hint: '18:00—24:00' },
    ],
    conclusion: '本周连续 6 天低于自身历史基线，改善趋势较稳定。',
    reason: '多个时段都低于自身基线，不依赖单一异常低值，但仍不能证明因果关系。',
    suggestion: '继续保持一个容易完成的节能行动，并观察后续一周趋势。',
    alertTime: '今天 21:15',
    alertTitle: '本周改善趋势已记录',
    alertBody: '今日仿真值较自身基线低 36%，积分只用于演示。',
    loop: {
      title: '改善闭环',
      text: '本周累计用电相对自身合理基线改善约 13%，系统已按规则发放 +40 低碳积分。',
      action: '查看积分明细',
    },
    extraRecords: [
      { id: 'improve-bonus', title: '本周相对自身基线改善（约 13%）', time: '今天 21:15', points: 40 },
    ],
  },
  {
    key: 'challenge',
    name: '低碳挑战周',
    shortName: '挑战周',
    tagline: '以匿名、同类型宿舍和自身改善展示活动效果',
    message: '以匿名、同类型宿舍和自身改善为原则展示校园活动效果。',
    today: 3.0,
    baseline: 4.2,
    delta: -28,
    status: '挑战进行中',
    tone: 'positive',
    grade: 'A',
    gradeCaption: '挑战参与者',
    points: 1375,
    carbon: 1.34,
    yoy: -9.8,
    selfDelta: -11.4,
    trend: [
      { label: '00', value: 0.4 },
      { label: '03', value: 0.3 },
      { label: '06', value: 0.3 },
      { label: '09', value: 0.3 },
      { label: '12', value: 0.4 },
      { label: '15', value: 0.6 },
      { label: '18', value: 0.4 },
      { label: '21', value: 0.3 },
    ],
    weekTrend: [
      { label: '一', value: 4.2 },
      { label: '二', value: 4.0 },
      { label: '三', value: 3.8 },
      { label: '四', value: 3.6 },
      { label: '五', value: 3.4 },
      { label: '六', value: 3.2 },
      { label: '日', value: 3.0 },
    ],
    monthTrend: [
      { label: '第1周', value: 27.5 },
      { label: '第2周', value: 25.8 },
      { label: '第3周', value: 24.1 },
      { label: '本周', value: 22.2 },
    ],
    categories: [
      { name: '深夜', value: 0.4, share: 13, color: '#E6B85C', hint: '00:00—06:00' },
      { name: '早间', value: 0.5, share: 17, color: '#92A8A0', hint: '06:00—09:00' },
      { name: '白天', value: 0.9, share: 30, color: '#8EBA62', hint: '09:00—18:00' },
      { name: '晚间', value: 1.2, share: 40, color: '#4D9B79', hint: '18:00—24:00' },
    ],
    conclusion: '挑战周用电持续改善，活动数据仍需以固定基线和完整样本复核。',
    reason: '仅与本宿舍历史基线及同类型匿名宿舍比较，不使用个人排名。',
    suggestion: '完成今天的低碳行动，并在活动结束后查看完整周期结果。',
    alertTime: '今天 21:10',
    alertTitle: '低碳挑战周进度更新',
    alertBody: '当前仿真活动期低于基线 28%，该结果不代表真实节能成效。',
    loop: {
      title: '挑战闭环',
      text: '挑战期仿真用电低于自身基线 28%，坚持每日打卡即可点亮 7 天演示徽章。',
      action: '去打卡',
    },
    extraRecords: [
      { id: 'challenge-stage', title: '挑战周阶段达标（第 4 天）', time: '今天 21:10', points: 12 },
    ],
  },
];

/** 低碳任务（口径来自 prototype/apps/mobile/src/data/tasks.ts）。 */
const TASKS = [
  {
    id: 'light',
    title: '离开宿舍前完成三秒回望',
    description: '用一次明确行动减少无效照明',
    points: 12,
    glyph: '光',
  },
  {
    id: 'aircon',
    title: '按学校与季节建议设置空调',
    description: '关好门窗，兼顾舒适与节能',
    points: 20,
    glyph: '温',
  },
  {
    id: 'standby',
    title: '睡前断开待机插排',
    description: '完成后观察夜间曲线变化',
    points: 15,
    glyph: '断',
  },
];

const CHECK_IN_POINTS = 8;
const CHALLENGE_BASE_DAYS = 4;
const CHALLENGE_TOTAL_DAYS = 7;

/** 固定的历史积分记录（演示口径，与移动端一致）。 */
const BASE_RECORDS = [
  { id: 'yesterday', title: '昨日低于个人基线', time: '昨天 22:05', points: 15 },
  { id: 'quiz', title: '完成低碳知识问答', time: '周二 19:20', points: 10 },
  { id: 'week', title: '连续节能 3 天', time: '周一 08:10', points: 30 },
];

/**
 * 匿名排行榜的其他宿舍（固定仿真值）：
 * delta 为本周用电相对自身历史基线的变化百分比，负值表示改善。
 */
const LEADERBOARD_OTHERS = [
  { name: '绿芽宿舍', delta: -15.2 },
  { name: '青禾宿舍', delta: -12.6 },
  { name: '1号宿舍', delta: -10.8 },
  { name: '松果宿舍', delta: -8.4 },
  { name: '4号宿舍', delta: -5.6 },
  { name: '星光宿舍', delta: -3.1 },
  { name: '山泉宿舍', delta: 1.9 },
];

const SELF_DORM_CODE = '青柠宿舍';

function getScenario(key) {
  for (let i = 0; i < SCENARIOS.length; i += 1) {
    if (SCENARIOS[i].key === key) {
      return SCENARIOS[i];
    }
  }
  return SCENARIOS[0];
}

module.exports = {
  CARBON_FACTOR_KG_PER_KWH,
  CARBON_FACTOR_SCOPE,
  SIMULATION_NOTICE,
  SCENARIOS,
  TASKS,
  CHECK_IN_POINTS,
  CHALLENGE_BASE_DAYS,
  CHALLENGE_TOTAL_DAYS,
  BASE_RECORDS,
  LEADERBOARD_OTHERS,
  SELF_DORM_CODE,
  getScenario,
};
