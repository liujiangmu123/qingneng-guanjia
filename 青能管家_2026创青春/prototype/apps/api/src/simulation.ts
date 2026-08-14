import {
  CARBON_FACTOR_BASIS,
  CARBON_FACTOR_KG_CO2_PER_KWH,
  DATA_NATURE_LABEL,
  SIMULATION_GENERATED_AT,
  type DormReading,
  type RuleCode,
  type RuleMatch,
  type ScenarioDefinition,
  type ScenarioId,
  type TaskStatus,
  type TrendRange,
} from "./model.js";
import { evaluateReading } from "./rule-engine.js";

/*
 * 确定性仿真数据
 *
 * 仿真对象为 5 栋高校宿舍楼（本项目只做高校宿舍用能，
 * 不含教学楼、图书馆、实验室等公共建筑）。
 * 全部数值为固定的原型仿真数据：同一场景在任何机器、任何时间
 * 返回完全相同的快照，不使用随机数与系统时钟。
 */

export const DORM_IDS = [
  "dorm-1",
  "dorm-2",
  "dorm-3",
  "dorm-4",
  "dorm-5",
] as const;

export type DormId = (typeof DORM_IDS)[number];

/** 宿舍楼注册表：基线约 60—120 kW/栋，容量约 150—220 kW。 */
const DORMS = [
  {
    id: "dorm-1",
    name: "一号宿舍楼",
    type: "六人间",
    capacityKw: 200,
    baselineWeekKwh: 9200,
  },
  {
    id: "dorm-2",
    name: "二号宿舍楼",
    type: "六人间",
    capacityKw: 190,
    baselineWeekKwh: 8600,
  },
  {
    id: "dorm-3",
    name: "三号宿舍楼",
    type: "四人间",
    capacityKw: 170,
    baselineWeekKwh: 7100,
  },
  {
    id: "dorm-4",
    name: "四号宿舍楼",
    type: "四人间",
    capacityKw: 160,
    baselineWeekKwh: 6300,
  },
  {
    id: "dorm-5",
    name: "五号宿舍楼",
    type: "六人间",
    capacityKw: 215,
    baselineWeekKwh: 10900,
  },
] as const;

/** 演示学生所在宿舍楼：所有场景效果均围绕该楼展开。 */
export const STUDENT_DORM_ID: DormId = "dorm-1";
/** 演示学生所在寝室的日用电基线（kWh/日，仿真值）。 */
const PERSONAL_DAY_BASELINE_KWH = 6.2;

const SCENARIOS: ScenarioDefinition[] = [
  {
    id: "normal",
    name: "正常宿舍",
    message: "用能处于该宿舍历史合理区间。",
    description:
      "5栋宿舍楼用能均处于各自历史合理区间，不触发任何规则（原型仿真数据）。",
    expectedRules: [],
    generatedAt: SIMULATION_GENERATED_AT,
  },
  {
    id: "evening-high",
    name: "晚间持续高负荷",
    message: "晚间用能持续高于历史同时段基线，建议检查长时间运行设备。",
    description:
      "一号宿舍楼晚间（18—24点）持续高于历史同时段基线，触发晚间持续高负荷规则（原型仿真数据）。",
    expectedRules: ["EVENING_SUSTAINED_HIGH"],
    generatedAt: SIMULATION_GENERATED_AT,
  },
  {
    id: "late-night",
    name: "深夜异常持续负荷",
    message:
      "当前用能水平明显高于该宿舍历史同时段基线，请检查是否存在长时间运行设备。",
    description:
      "一号宿舍楼深夜（0—6点）明显高于历史同时段基线且持续，触发深夜异常持续负荷规则，仅作为人工复核线索（原型仿真数据）。",
    expectedRules: ["LATE_NIGHT_PERSISTENT"],
    generatedAt: SIMULATION_GENERATED_AT,
  },
  {
    id: "improving",
    name: "节能改善",
    message: "本周相对自身合理基线改善，获得低碳积分。",
    description:
      "一号宿舍楼本周累计用电相对自身合理周基线改善约13%，触发节能改善记录规则并授予低碳积分（原型仿真数据）。",
    expectedRules: ["IMPROVEMENT_RECORDED"],
    generatedAt: SIMULATION_GENERATED_AT,
  },
  {
    id: "challenge",
    name: "低碳挑战周",
    message: "以匿名、同类型宿舍和自身改善为原则展示校园活动效果。",
    description:
      "低碳挑战周期间 3 栋宿舍楼达成自身改善目标并触发改善记录，以匿名代号在同类型宿舍间展示聚合效果（原型仿真数据）。",
    expectedRules: ["IMPROVEMENT_RECORDED"],
    generatedAt: SIMULATION_GENERATED_AT,
  },
];

interface DormPreset {
  /** 当前功率（kW）。 */
  currentKw: number;
  /** 历史同时段基线功率（kW）：晚间基线约 60—120，深夜基线明显更低。 */
  baselineKw: number;
  /** 当前偏离状态已持续分钟数。 */
  sustainedMinutes: number;
  /** 本周累计用电量（kWh）。 */
  weekKwh: number;
}

interface ScenarioPreset {
  measuredAt: string;
  dorms: Record<DormId, DormPreset>;
}

const SCENARIO_PRESETS: Record<ScenarioId, ScenarioPreset> = {
  normal: {
    measuredAt: "2026-06-15T20:30:00+08:00",
    dorms: {
      "dorm-1": { currentKw: 97, baselineKw: 95, sustainedMinutes: 10, weekKwh: 9150 },
      "dorm-2": { currentKw: 86, baselineKw: 88, sustainedMinutes: 5, weekKwh: 8680 },
      "dorm-3": { currentKw: 74, baselineKw: 72, sustainedMinutes: 10, weekKwh: 7060 },
      "dorm-4": { currentKw: 62, baselineKw: 64, sustainedMinutes: 5, weekKwh: 6350 },
      "dorm-5": { currentKw: 115, baselineKw: 112, sustainedMinutes: 10, weekKwh: 10850 },
    },
  },
  "evening-high": {
    measuredAt: "2026-06-15T21:15:00+08:00",
    dorms: {
      "dorm-1": { currentKw: 132, baselineKw: 95, sustainedMinutes: 65, weekKwh: 9320 },
      "dorm-2": { currentKw: 90, baselineKw: 88, sustainedMinutes: 10, weekKwh: 8640 },
      "dorm-3": { currentKw: 74, baselineKw: 72, sustainedMinutes: 10, weekKwh: 7120 },
      "dorm-4": { currentKw: 66, baselineKw: 64, sustainedMinutes: 10, weekKwh: 6320 },
      "dorm-5": { currentKw: 116, baselineKw: 112, sustainedMinutes: 15, weekKwh: 10870 },
    },
  },
  "late-night": {
    // 深夜时段的历史同时段基线明显低于晚间基线（仿真设定约为晚间的 45%）。
    measuredAt: "2026-06-16T01:40:00+08:00",
    dorms: {
      "dorm-1": { currentKw: 78, baselineKw: 42, sustainedMinutes: 85, weekKwh: 9260 },
      "dorm-2": { currentKw: 38, baselineKw: 39, sustainedMinutes: 5, weekKwh: 8620 },
      "dorm-3": { currentKw: 33, baselineKw: 32, sustainedMinutes: 10, weekKwh: 7090 },
      "dorm-4": { currentKw: 27, baselineKw: 28, sustainedMinutes: 5, weekKwh: 6310 },
      "dorm-5": { currentKw: 52, baselineKw: 50, sustainedMinutes: 10, weekKwh: 10920 },
    },
  },
  improving: {
    measuredAt: "2026-06-15T20:30:00+08:00",
    dorms: {
      "dorm-1": { currentKw: 84, baselineKw: 95, sustainedMinutes: 90, weekKwh: 8000 },
      "dorm-2": { currentKw: 87, baselineKw: 88, sustainedMinutes: 10, weekKwh: 8570 },
      "dorm-3": { currentKw: 71, baselineKw: 72, sustainedMinutes: 5, weekKwh: 7080 },
      "dorm-4": { currentKw: 63, baselineKw: 64, sustainedMinutes: 5, weekKwh: 6280 },
      "dorm-5": { currentKw: 111, baselineKw: 112, sustainedMinutes: 10, weekKwh: 10830 },
    },
  },
  challenge: {
    measuredAt: "2026-06-17T20:00:00+08:00",
    dorms: {
      "dorm-1": { currentKw: 82, baselineKw: 95, sustainedMinutes: 70, weekKwh: 8180 },
      "dorm-2": { currentKw: 85, baselineKw: 88, sustainedMinutes: 10, weekKwh: 8390 },
      "dorm-3": { currentKw: 63, baselineKw: 72, sustainedMinutes: 60, weekKwh: 6390 },
      "dorm-4": { currentKw: 56, baselineKw: 64, sustainedMinutes: 55, weekKwh: 5670 },
      "dorm-5": { currentKw: 108, baselineKw: 112, sustainedMinutes: 10, weekKwh: 10620 },
    },
  },
};

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function carbonKgOf(kwh: number): number {
  return round2(kwh * CARBON_FACTOR_KG_CO2_PER_KWH);
}

export function listScenarios(): ScenarioDefinition[] {
  return SCENARIOS.map((scenario) => ({
    ...scenario,
    expectedRules: [...scenario.expectedRules],
  }));
}

export function getScenario(id: ScenarioId): ScenarioDefinition {
  const scenario = SCENARIOS.find((item) => item.id === id);
  if (scenario === undefined) {
    throw new Error(`未知的仿真场景：${id}`);
  }
  return { ...scenario, expectedRules: [...scenario.expectedRules] };
}

export function expectedRulesForScenario(scenarioId: ScenarioId): RuleCode[] {
  return getScenario(scenarioId).expectedRules;
}

export function getDormReadings(scenarioId: ScenarioId): DormReading[] {
  const preset = SCENARIO_PRESETS[scenarioId];
  return DORMS.map((dorm) => {
    const values = preset.dorms[dorm.id];
    return {
      dormId: dorm.id,
      dormName: dorm.name,
      dormType: dorm.type,
      measuredAt: preset.measuredAt,
      currentKw: values.currentKw,
      baselineKw: values.baselineKw,
      capacityKw: dorm.capacityKw,
      sustainedMinutes: values.sustainedMinutes,
      weekKwh: values.weekKwh,
      baselineWeekKwh: dorm.baselineWeekKwh,
    };
  });
}

function studentDormReading(scenarioId: ScenarioId): DormReading {
  const reading = getDormReadings(scenarioId).find(
    (item) => item.dormId === STUDENT_DORM_ID,
  );
  if (reading === undefined) {
    throw new Error(`仿真数据缺少演示学生所在宿舍楼：${STUDENT_DORM_ID}`);
  }
  return reading;
}

function statusOfReading(reading: DormReading): "normal" | "attention" | "improved" {
  const matches = evaluateReading(reading);
  if (matches.some((item) => item.kind === "anomaly")) {
    return "attention";
  }
  if (matches.some((item) => item.kind === "improvement")) {
    return "improved";
  }
  return "normal";
}

/** 本周相对自身周基线的改善百分比（正值表示改善）。 */
function improvementPercentOf(reading: DormReading): number {
  return round1((1 - reading.weekKwh / reading.baselineWeekKwh) * 100);
}

interface ChallengeEntry {
  /** 匿名宿舍代号（默认匿名原则，不展示真实楼名）。 */
  alias: string;
  improvementPercent: number;
  reachedGoal: boolean;
  isSelf: boolean;
}

interface ChallengeBoard {
  name: string;
  period: { startsAt: string; endsAt: string };
  principle: string;
  myDorm: { alias: string; improvementPercent: number; reachedGoal: boolean };
  groups: Array<{ dormType: string; entries: ChallengeEntry[] }>;
  note: string;
}

/** 低碳挑战周看板：仅 challenge 场景返回，其余场景为 null。 */
export function getChallengeBoard(scenarioId: ScenarioId): ChallengeBoard | null {
  if (scenarioId !== "challenge") {
    return null;
  }

  const readings = getDormReadings(scenarioId);
  const aliasById = new Map<string, string>();
  const typeCounters = new Map<string, number>();
  for (const dorm of DORMS) {
    const next = (typeCounters.get(dorm.type) ?? 0) + 1;
    typeCounters.set(dorm.type, next);
    aliasById.set(dorm.id, `${dorm.type}-${String(next).padStart(2, "0")}`);
  }

  const entryOf = (reading: DormReading): ChallengeEntry => ({
    alias: aliasById.get(reading.dormId) ?? reading.dormId,
    improvementPercent: improvementPercentOf(reading),
    reachedGoal: evaluateReading(reading).some(
      (item) => item.ruleCode === "IMPROVEMENT_RECORDED",
    ),
    isSelf: reading.dormId === STUDENT_DORM_ID,
  });

  const dormTypes = [...new Set(DORMS.map((dorm) => dorm.type))];
  const groups = dormTypes.map((dormType) => {
    const entries = readings
      .filter((reading) => reading.dormType === dormType)
      .map(entryOf)
      .sort(
        (a, b) =>
          b.improvementPercent - a.improvementPercent ||
          a.alias.localeCompare(b.alias),
      );
    return { dormType, entries };
  });

  const myEntry = entryOf(studentDormReading(scenarioId));
  return {
    name: "低碳挑战周",
    period: {
      startsAt: "2026-06-15T00:00:00+08:00",
      endsAt: "2026-06-21T23:59:59+08:00",
    },
    principle: "匿名代号、同类型宿舍对比、以自身改善为主",
    myDorm: {
      alias: myEntry.alias,
      improvementPercent: myEntry.improvementPercent,
      reachedGoal: myEntry.reachedGoal,
    },
    groups,
    note: `排行榜默认使用匿名宿舍代号，仅在同类型宿舍之间比较（${DATA_NATURE_LABEL}）。`,
  };
}

export function getStudentDashboard(scenarioId: ScenarioId) {
  const scenario = getScenario(scenarioId);
  const own = studentDormReading(scenarioId);
  const ratio = own.currentKw / own.baselineKw;
  const usageKwh = round1(PERSONAL_DAY_BASELINE_KWH * ratio);
  const weeklyImprovementPercent = improvementPercentOf(own);

  return {
    studentAlias: "演示学生",
    scope:
      "仅展示本人所在寝室与本宿舍楼的演示聚合数据，不含其他学生、寝室门牌或设备标识（原型仿真数据）。",
    scenarioInfo: {
      id: scenario.id,
      name: scenario.name,
      message: scenario.message,
    },
    today: {
      usageKwh,
      baselineKwh: PERSONAL_DAY_BASELINE_KWH,
      changePercent: round1((ratio - 1) * 100),
      carbonKg: carbonKgOf(usageKwh),
      carbonFactorKgCo2PerKwh: CARBON_FACTOR_KG_CO2_PER_KWH,
      carbonBasis: CARBON_FACTOR_BASIS,
    },
    dorm: {
      dormId: own.dormId,
      dormName: own.dormName,
      dormType: own.dormType,
      currentKw: own.currentKw,
      baselineKw: own.baselineKw,
      sustainedMinutes: own.sustainedMinutes,
      weeklyImprovementPercent,
      status: statusOfReading(own),
    },
    pointsBalance:
      scenarioId === "improving" ? 1440 : scenarioId === "challenge" ? 1400 : 1320,
    pendingTasks:
      scenarioId === "improving" || scenarioId === "challenge" ? 1 : 2,
    anonymousRankPercentile:
      scenarioId === "improving" ? 12 : scenarioId === "challenge" ? 15 : 28,
    challenge: getChallengeBoard(scenarioId),
  };
}

const TREND_PATTERN = [5.8, 6.1, 5.7, 6.4, 6, 5.5, 5.2];

export function getStudentTrend(scenarioId: ScenarioId, range: TrendRange) {
  const own = studentDormReading(scenarioId);
  const multiplier = own.currentKw / own.baselineKw;
  const days = range === "7d" ? 7 : 30;
  const start = range === "7d" ? Date.UTC(2026, 5, 9) : Date.UTC(2026, 4, 17);
  const points = Array.from({ length: days }, (_, index) => {
    const patternValue = TREND_PATTERN[index % TREND_PATTERN.length] ?? 5.8;
    const deterministicVariation = range === "30d" ? (index % 3) * 0.1 : 0;
    return {
      date: new Date(start + index * 86_400_000).toISOString().slice(0, 10),
      usageKwh: round1((patternValue + deterministicVariation) * multiplier),
      baselineKwh: PERSONAL_DAY_BASELINE_KWH,
    };
  });
  const totalKwh = round1(points.reduce((sum, point) => sum + point.usageKwh, 0));

  return {
    scope: "本人所在寝室的日用电走势（原型仿真数据）",
    range,
    unit: "kWh",
    points,
    summary: {
      totalKwh,
      averageKwh: round1(totalKwh / days),
      carbonKg: carbonKgOf(totalKwh),
      carbonBasis: CARBON_FACTOR_BASIS,
    },
  };
}

export function getStudentPoints(scenarioId: ScenarioId) {
  const improving = scenarioId === "improving";
  const challenge = scenarioId === "challenge";
  const history = [
    ...(improving
      ? [
          {
            id: "points-003",
            title: "本周用电低于自身合理基线，记录节能改善",
            points: 120,
            occurredAt: "2026-06-15T20:30:00+08:00",
          },
        ]
      : []),
    ...(challenge
      ? [
          {
            id: "points-004",
            title: "低碳挑战周：达成自身改善目标",
            points: 80,
            occurredAt: "2026-06-17T20:00:00+08:00",
          },
        ]
      : []),
    {
      id: "points-001",
      title: "完成宿舍节能打卡",
      points: 30,
      occurredAt: "2026-06-14T09:00:00+08:00",
    },
    {
      id: "points-002",
      title: "参与宿舍节能知识问答",
      points: 20,
      occurredAt: "2026-06-06T18:00:00+08:00",
    },
  ];

  return {
    balance: improving ? 1440 : challenge ? 1400 : 1320,
    level: improving || challenge ? "低碳先锋" : "节能新人",
    weeklyEarned: improving ? 150 : challenge ? 110 : 30,
    note: "低碳积分仅用于校园绿色激励（原型仿真数据），不涉及现金交易。",
    history,
  };
}

export function getStudentTasks(scenarioId: ScenarioId, status: TaskStatus) {
  const improved = scenarioId === "improving" || scenarioId === "challenge";
  const tasks = [
    {
      id: "task-001",
      title: "离开寝室随手关灯、断开充电器",
      points: 20,
      status: "completed",
      dueDate: "2026-06-15",
    },
    {
      id: "task-002",
      title: "完成宿舍节能知识问答",
      points: 30,
      status: "completed",
      dueDate: "2026-06-16",
    },
    {
      id: "task-003",
      title: "参加宿舍节能打卡（连续 7 天）",
      points: 50,
      status: improved ? "completed" : "todo",
      dueDate: "2026-06-17",
    },
    {
      id: "task-004",
      title: "提交一条宿舍节能小建议",
      points: 40,
      status: "todo",
      dueDate: "2026-06-20",
    },
  ];

  return {
    scope: "宿舍低碳生活任务（原型仿真数据）",
    status,
    items:
      status === "all" ? tasks : tasks.filter((task) => task.status === status),
  };
}

export function getAdminDorms(scenarioId: ScenarioId) {
  return getDormReadings(scenarioId).map((reading) => ({
    ...reading,
    deviationPercent: round1(
      ((reading.currentKw - reading.baselineKw) / reading.baselineKw) * 100,
    ),
    weekChangePercent: round1(
      (reading.weekKwh / reading.baselineWeekKwh - 1) * 100,
    ),
    status: statusOfReading(reading),
  }));
}

export function getAdminOverview(scenarioId: ScenarioId, matches: RuleMatch[]) {
  const readings = getDormReadings(scenarioId);
  const totalCurrentKw = round1(
    readings.reduce((sum, item) => sum + item.currentKw, 0),
  );
  const totalBaselineKw = round1(
    readings.reduce((sum, item) => sum + item.baselineKw, 0),
  );
  const totalWeekKwh = round1(
    readings.reduce((sum, item) => sum + item.weekKwh, 0),
  );
  const totalBaselineWeekKwh = round1(
    readings.reduce((sum, item) => sum + item.baselineWeekKwh, 0),
  );

  return {
    scope: "5 栋宿舍楼的楼栋级聚合（原型仿真数据），不含学生与寝室级明细。",
    dormCount: readings.length,
    totalCurrentKw,
    totalBaselineKw,
    changeFromBaselinePercent: round1(
      (totalCurrentKw / totalBaselineKw - 1) * 100,
    ),
    totalWeekKwh,
    totalBaselineWeekKwh,
    weekChangePercent: round1((totalWeekKwh / totalBaselineWeekKwh - 1) * 100),
    estimatedWeekCarbonKg: carbonKgOf(totalWeekKwh),
    carbonBasis: CARBON_FACTOR_BASIS,
    activeAnomalies: matches.filter((item) => item.kind === "anomaly").length,
    improvementEvents: matches.filter((item) => item.kind === "improvement")
      .length,
    dataFreshness: "固定仿真快照（原型仿真数据）",
  };
}

export function getAdminEvents(matches: RuleMatch[]) {
  return matches.map((item) => ({
    ...item,
    state: item.kind === "improvement" ? "recognized" : "open",
    owner: item.kind === "improvement" ? "节能活动演示组" : "后勤值班演示组",
    suggestedAction:
      item.kind === "improvement"
        ? "已记录改善并授予低碳积分，无需处置。"
        : "建议按学校既有流程进行人工复核；本条不构成安全结论，不推断具体电器与人员是否在寝。",
  }));
}

export function getAdminActivities(scenarioId: ScenarioId) {
  const isChallenge = scenarioId === "challenge";
  const readings = getDormReadings(scenarioId);
  const savedKwh = isChallenge
    ? round1(
        readings.reduce(
          (sum, item) => sum + Math.max(0, item.baselineWeekKwh - item.weekKwh),
          0,
        ),
      )
    : 0;
  const improvedDormCount = isChallenge
    ? readings.filter((reading) =>
        evaluateReading(reading).some(
          (item) => item.ruleCode === "IMPROVEMENT_RECORDED",
        ),
      ).length
    : 0;

  return [
    {
      id: "activity-001",
      name: "低碳挑战周",
      status: isChallenge ? "running" : "planned",
      principle: "匿名代号、同类型宿舍对比、以自身改善为主",
      participantDormCount: isChallenge ? readings.length : 0,
      improvedDormCount,
      estimatedSavedKwh: savedKwh,
      estimatedCarbonSavedKg: carbonKgOf(savedKwh),
      carbonBasis: CARBON_FACTOR_BASIS,
      startsAt: "2026-06-15T00:00:00+08:00",
      endsAt: "2026-06-21T23:59:59+08:00",
    },
    {
      id: "activity-002",
      name: "宿舍熄灯一小时",
      status: "planned",
      principle: "自愿参与，不做强制断电",
      participantDormCount: 0,
      improvedDormCount: 0,
      estimatedSavedKwh: 0,
      estimatedCarbonSavedKg: 0,
      carbonBasis: CARBON_FACTOR_BASIS,
      startsAt: "2026-06-20T21:00:00+08:00",
      endsAt: "2026-06-20T22:00:00+08:00",
    },
  ];
}
