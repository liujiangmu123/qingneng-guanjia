import {
  DATA_NATURE_LABEL,
  type DormReading,
  type RuleCode,
  type RuleMatch,
} from "./model.js";

/*
 * 规则引擎（确定性阈值版）
 *
 * 语义边界：所有规则只对“宿舍楼栋级”用能读数做可解释的阈值比较，
 * 输出仅作为人工复核线索或改善记录：
 * - 不推断具体电器；
 * - 不判断人员是否在寝；
 * - 不替代漏电保护器、空气开关或学校既有安全制度，不作安全承诺。
 */

/** 晚间时间窗：18:00—24:00（按读数时间字符串中的本地小时判断）。 */
export const EVENING_START_HOUR = 18;
/** 深夜时间窗：00:00—06:00（按读数时间字符串中的本地小时判断）。 */
export const LATE_NIGHT_END_HOUR = 6;
/** 晚间规则：当前功率不低于历史同时段基线的 130%。 */
export const EVENING_THRESHOLD_PERCENT = 130;
/** 晚间规则：持续不少于 45 分钟。 */
export const EVENING_MIN_SUSTAINED_MINUTES = 45;
/** 深夜规则：当前功率不低于历史同时段基线的 150%。 */
export const LATE_NIGHT_THRESHOLD_PERCENT = 150;
/** 深夜规则：持续不少于 60 分钟。 */
export const LATE_NIGHT_MIN_SUSTAINED_MINUTES = 60;
/** 改善规则：本周累计用电不高于自身合理周基线的 92%（即改善至少 8%）。 */
export const IMPROVEMENT_MAX_PERCENT_OF_BASELINE = 92;

const ANOMALY_REVIEW_NOTE =
  `本提示仅为人工复核线索（${DATA_NATURE_LABEL}）：` +
  "不推断具体电器，不判断人员是否在寝，" +
  "不替代漏电保护器、空气开关或学校既有安全制度，不承诺防止火灾或杜绝事故。";

const IMPROVEMENT_REVIEW_NOTE =
  `改善以该宿舍自身历史基线为参照（${DATA_NATURE_LABEL}），` +
  "不与其他宿舍攀比；记录改善后授予低碳积分。";

export interface RuleDefinition {
  code: RuleCode;
  name: string;
  kind: "anomaly" | "improvement";
  window: string;
  condition: string;
  boundary: string;
}

export const RULE_DEFINITIONS: RuleDefinition[] = [
  {
    code: "EVENING_SUSTAINED_HIGH",
    name: "晚间持续高负荷",
    kind: "anomaly",
    window: "晚间18:00—24:00",
    condition:
      "晚间时段当前功率 ≥ 历史同时段基线 × 130%，且持续 ≥ 45 分钟。",
    boundary: ANOMALY_REVIEW_NOTE,
  },
  {
    code: "LATE_NIGHT_PERSISTENT",
    name: "深夜异常持续负荷",
    kind: "anomaly",
    window: "深夜00:00—06:00",
    condition:
      "深夜时段当前功率 ≥ 历史同时段基线 × 150%，且持续 ≥ 60 分钟（仅作为人工复核线索）。",
    boundary: ANOMALY_REVIEW_NOTE,
  },
  {
    code: "IMPROVEMENT_RECORDED",
    name: "节能改善记录",
    kind: "improvement",
    window: "本周（自然周）",
    condition:
      "本周累计用电 ≤ 自身合理周基线 × 92%（相对自身基线改善不少于 8%）。",
    boundary: IMPROVEMENT_REVIEW_NOTE,
  },
];

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

/** 从固定格式的本地时间字符串（如 2026-06-15T21:15:00+08:00）提取小时。 */
function localHour(timestamp: string): number {
  const match = /T(\d{2}):/.exec(timestamp);
  return match === null ? Number.NaN : Number(match[1]);
}

export function evaluateReading(reading: DormReading): RuleMatch[] {
  const matches: RuleMatch[] = [];
  const hour = localHour(reading.measuredAt);
  const isEvening = hour >= EVENING_START_HOUR && hour <= 23;
  const isLateNight = hour >= 0 && hour < LATE_NIGHT_END_HOUR;
  const powerDeviationPercent = round1(
    (reading.currentKw / reading.baselineKw - 1) * 100,
  );

  if (
    isEvening &&
    reading.currentKw * 100 >= reading.baselineKw * EVENING_THRESHOLD_PERCENT &&
    reading.sustainedMinutes >= EVENING_MIN_SUSTAINED_MINUTES
  ) {
    matches.push({
      eventId: `${reading.dormId}-evening_sustained_high`,
      ruleCode: "EVENING_SUSTAINED_HIGH",
      kind: "anomaly",
      severity: "medium",
      title: "晚间持续高负荷",
      dormId: reading.dormId,
      dormName: reading.dormName,
      measuredAt: reading.measuredAt,
      window: "晚间18:00—24:00",
      currentValue: reading.currentKw,
      baselineValue: reading.baselineKw,
      unit: "kW",
      deviationPercent: powerDeviationPercent,
      sustainedMinutes: reading.sustainedMinutes,
      explanation:
        `${reading.dormName}晚间当前功率 ${reading.currentKw} kW，` +
        `历史同时段基线 ${reading.baselineKw} kW，` +
        `高出基线约 ${powerDeviationPercent}%，已持续 ${reading.sustainedMinutes} 分钟。` +
        "建议按学校流程人工复核是否存在长时间运行设备。",
      reviewNote: ANOMALY_REVIEW_NOTE,
    });
  }

  if (
    isLateNight &&
    reading.currentKw * 100 >=
      reading.baselineKw * LATE_NIGHT_THRESHOLD_PERCENT &&
    reading.sustainedMinutes >= LATE_NIGHT_MIN_SUSTAINED_MINUTES
  ) {
    matches.push({
      eventId: `${reading.dormId}-late_night_persistent`,
      ruleCode: "LATE_NIGHT_PERSISTENT",
      kind: "anomaly",
      severity: "medium",
      title: "深夜异常持续负荷",
      dormId: reading.dormId,
      dormName: reading.dormName,
      measuredAt: reading.measuredAt,
      window: "深夜00:00—06:00",
      currentValue: reading.currentKw,
      baselineValue: reading.baselineKw,
      unit: "kW",
      deviationPercent: powerDeviationPercent,
      sustainedMinutes: reading.sustainedMinutes,
      explanation:
        `${reading.dormName}深夜当前功率 ${reading.currentKw} kW，` +
        `明显高于历史同时段基线 ${reading.baselineKw} kW（约 ${powerDeviationPercent}%），` +
        `已持续 ${reading.sustainedMinutes} 分钟。` +
        "本条仅作为人工复核线索，请按学校流程检查是否存在长时间运行设备。",
      reviewNote: ANOMALY_REVIEW_NOTE,
    });
  }

  if (
    reading.weekKwh * 100 <=
    reading.baselineWeekKwh * IMPROVEMENT_MAX_PERCENT_OF_BASELINE
  ) {
    const weekDeviationPercent = round1(
      (reading.weekKwh / reading.baselineWeekKwh - 1) * 100,
    );
    const improvementPercent = round1(
      (1 - reading.weekKwh / reading.baselineWeekKwh) * 100,
    );
    matches.push({
      eventId: `${reading.dormId}-improvement_recorded`,
      ruleCode: "IMPROVEMENT_RECORDED",
      kind: "improvement",
      severity: "positive",
      title: "节能改善记录",
      dormId: reading.dormId,
      dormName: reading.dormName,
      measuredAt: reading.measuredAt,
      window: "本周（自然周）",
      currentValue: reading.weekKwh,
      baselineValue: reading.baselineWeekKwh,
      unit: "kWh",
      deviationPercent: weekDeviationPercent,
      sustainedMinutes: reading.sustainedMinutes,
      explanation:
        `${reading.dormName}本周累计用电 ${reading.weekKwh} kWh，` +
        `低于自身合理周基线 ${reading.baselineWeekKwh} kWh，` +
        `相对自身基线改善约 ${improvementPercent}%，已记录改善并授予低碳积分。`,
      reviewNote: IMPROVEMENT_REVIEW_NOTE,
    });
  }

  return matches;
}

export function evaluateReadings(readings: DormReading[]): RuleMatch[] {
  return readings.flatMap(evaluateReading);
}
