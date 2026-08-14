export const SCENARIO_IDS = [
  "normal",
  "evening-high",
  "late-night",
  "improving",
  "challenge",
] as const;

export type ScenarioId = (typeof SCENARIO_IDS)[number];
export type DemoRole = "student" | "admin";
export type TrendRange = "7d" | "30d";
export type TaskStatus = "all" | "todo" | "completed";

export const SIMULATION_GENERATED_AT = "2026-06-15T08:00:00.000Z";

/** 所有业务响应统一携带的数据性质标注。 */
export const DATA_NATURE_LABEL = "原型仿真数据";

/** 碳排折算因子：甘肃省2023年电力平均排放因子，估算口径。 */
export const CARBON_FACTOR_KG_CO2_PER_KWH = 0.4471;
export const CARBON_FACTOR_BASIS =
  "按甘肃省2023年电力平均排放因子 0.4471 kgCO₂/kWh 估算（估算口径，仅用于原型演示换算，非计量认证）";

export const RULE_CODES = [
  "EVENING_SUSTAINED_HIGH",
  "LATE_NIGHT_PERSISTENT",
  "IMPROVEMENT_RECORDED",
] as const;

export type RuleCode = (typeof RULE_CODES)[number];

export interface ScenarioDefinition {
  id: ScenarioId;
  /** 场景中文名称，与 project-facts.json demoScenarios 一致。 */
  name: string;
  /** 面向学生的提示语，与 project-facts.json demoScenarios 一致。 */
  message: string;
  /** 场景说明（原型仿真数据）。 */
  description: string;
  /** 该场景预期触发的规则码集合（空数组表示不触发任何规则）。 */
  expectedRules: RuleCode[];
  generatedAt: string;
}

/** 单栋宿舍楼在固定仿真快照中的读数。 */
export interface DormReading {
  dormId: string;
  dormName: string;
  /** 宿舍类型（用于同类型宿舍对比），如“四人间”“六人间”。 */
  dormType: string;
  measuredAt: string;
  /** 当前功率（kW，15 分钟窗口均值，仿真值）。 */
  currentKw: number;
  /** 历史同时段基线功率（kW，仿真值）。 */
  baselineKw: number;
  /** 配电容量参考（kW，仅供展示，不参与规则判断）。 */
  capacityKw: number;
  /** 当前高于/低于基线状态已持续的分钟数。 */
  sustainedMinutes: number;
  /** 本周累计用电量（kWh，仿真值）。 */
  weekKwh: number;
  /** 自身合理周基线电量（kWh，仿真值）。 */
  baselineWeekKwh: number;
}

/** 规则命中结果：必须可解释（基线值、当前值、持续分钟数）。 */
export interface RuleMatch {
  eventId: string;
  ruleCode: RuleCode;
  kind: "anomaly" | "improvement";
  severity: "medium" | "positive";
  title: string;
  dormId: string;
  dormName: string;
  measuredAt: string;
  /** 规则适用的时间窗口说明，如“晚间18:00—24:00”。 */
  window: string;
  /** 当前值（异常规则为 kW，改善规则为本周 kWh）。 */
  currentValue: number;
  /** 基线值（异常规则为历史同时段基线 kW，改善规则为周基线 kWh）。 */
  baselineValue: number;
  unit: "kW" | "kWh";
  /** 相对基线的偏离百分比，正值表示高于基线，负值表示低于基线。 */
  deviationPercent: number;
  sustainedMinutes: number;
  /** 中文可解释说明：给出基线值、当前值、持续分钟数。 */
  explanation: string;
  /** 能力边界声明：不推断具体电器、不判断在寝、不作安全承诺。 */
  reviewNote: string;
}

/** 鉴权通道：bearer = 演示令牌，header = 演示请求头（向后兼容）。 */
export type PrincipalChannel = "bearer" | "header";

export interface DemoPrincipal {
  role: DemoRole;
  userId: string;
  via: PrincipalChannel;
}

export interface SimulatedResponse<T> {
  simulation: true;
  dataNature: string;
  scenario?: ScenarioId;
  generatedAt: string;
  data: T;
}

export function simulated<T>(
  data: T,
  scenario?: ScenarioId,
): SimulatedResponse<T> {
  return {
    simulation: true,
    dataNature: DATA_NATURE_LABEL,
    ...(scenario === undefined ? {} : { scenario }),
    generatedAt: SIMULATION_GENERATED_AT,
    data,
  };
}
