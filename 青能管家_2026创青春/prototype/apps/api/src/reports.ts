import { overlaidTaskItems } from "./ledger.js";
import {
  CARBON_FACTOR_BASIS,
  CARBON_FACTOR_KG_CO2_PER_KWH,
  type ScenarioId,
} from "./model.js";
import type { RuntimeStore } from "./runtime-state.js";
import {
  STUDENT_DORM_ID,
  getAdminActivities,
  getAdminDorms,
  getChallengeBoard,
  getScenario,
  getStudentPoints,
  type DormId,
} from "./simulation.js";

/*
 * 结构化周报（原型仿真数据）
 *
 * 管理端：宿舍楼栋级明细 + 校园汇总 + 复核进度 + 活动效果；
 * 学生端：仅本人宿舍楼 + 匿名校园聚合 + 个人积分与任务，
 * 不含其他宿舍楼名称（分级授权与默认匿名原则）。
 */

export const REPORT_WEEK = {
  startsAt: "2026-06-15",
  endsAt: "2026-06-21",
  label: "仿真自然周：2026-06-15 至 2026-06-21（原型仿真数据）",
} as const;

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function carbonKgOf(kwh: number): number {
  return round2(kwh * CARBON_FACTOR_KG_CO2_PER_KWH);
}

function scenarioInfoOf(scenario: ScenarioId) {
  const definition = getScenario(scenario);
  return {
    id: definition.id,
    name: definition.name,
    message: definition.message,
  };
}

function activityEffectOf(scenario: ScenarioId) {
  const activity = getAdminActivities(scenario)[0];
  if (activity === undefined) {
    return null;
  }
  return {
    name: activity.name,
    status: activity.status,
    principle: activity.principle,
    participantDormCount: activity.participantDormCount,
    improvedDormCount: activity.improvedDormCount,
    estimatedSavedKwh: activity.estimatedSavedKwh,
    estimatedCarbonSavedKg: activity.estimatedCarbonSavedKg,
    carbonBasis: activity.carbonBasis,
  };
}

export function buildManagerWeeklyReport(
  scenario: ScenarioId,
  store: RuntimeStore,
  buildingId?: DormId,
) {
  const dorms = getAdminDorms(scenario);
  const events = store.listEvents({ scenario });
  const anomalies = events.filter((event) => event.kind === "anomaly");
  const improvements = events.filter((event) => event.kind === "improvement");

  const totalWeekKwh = round1(
    dorms.reduce((sum, dorm) => sum + dorm.weekKwh, 0),
  );
  const totalBaselineWeekKwh = round1(
    dorms.reduce((sum, dorm) => sum + dorm.baselineWeekKwh, 0),
  );
  const weekChangePercent = round1(
    (totalWeekKwh / totalBaselineWeekKwh - 1) * 100,
  );

  const buildings = dorms
    .filter((dorm) => buildingId === undefined || dorm.dormId === buildingId)
    .map((dorm) => {
      const dormEvents = events.filter((event) => event.dormId === dorm.dormId);
      const improvement = dormEvents.find(
        (event) => event.kind === "improvement",
      );
      return {
        dormId: dorm.dormId,
        dormName: dorm.dormName,
        dormType: dorm.dormType,
        weekKwh: dorm.weekKwh,
        baselineWeekKwh: dorm.baselineWeekKwh,
        weekChangePercent: dorm.weekChangePercent,
        estimatedCarbonKg: carbonKgOf(dorm.weekKwh),
        anomalyEventCount: dormEvents.filter(
          (event) => event.kind === "anomaly",
        ).length,
        improvementRecorded: improvement !== undefined,
        improvementPercent:
          improvement === undefined
            ? null
            : round1((1 - dorm.weekKwh / dorm.baselineWeekKwh) * 100),
        status: dorm.status,
      };
    });

  const activityEffect = activityEffectOf(scenario);
  const highlights = [
    `本周 ${dorms.length} 栋宿舍楼累计用电 ${totalWeekKwh} kWh，相对自身周基线合计变化 ${weekChangePercent}%。`,
    anomalies.length > 0
      ? `产生 ${anomalies.length} 条异常用电人工复核线索，请在事件复核工作流中处理（GET /api/v1/events）。`
      : "本周无异常用电人工复核线索。",
    improvements.length > 0
      ? `记录 ${improvements.length} 条节能改善（相对自身周基线改善 ≥ 8%），已授予低碳积分。`
      : "本周暂无达到 8% 阈值的节能改善记录。",
    ...(activityEffect !== null && activityEffect.status === "running"
      ? [
          `低碳挑战周进行中：${activityEffect.improvedDormCount} 栋宿舍达成自身改善目标，估算节电 ${activityEffect.estimatedSavedKwh} kWh。`,
        ]
      : []),
  ];

  return {
    audience: "manager" as const,
    audienceLabel: "管理端（宿舍楼栋级聚合）",
    period: REPORT_WEEK,
    scenarioInfo: scenarioInfoOf(scenario),
    focusBuildingId: buildingId ?? null,
    summary: {
      dormCount: dorms.length,
      totalWeekKwh,
      totalBaselineWeekKwh,
      weekChangePercent,
      estimatedCarbonKg: carbonKgOf(totalWeekKwh),
      carbonFactorKgCo2PerKwh: CARBON_FACTOR_KG_CO2_PER_KWH,
      carbonBasis: CARBON_FACTOR_BASIS,
      anomalyEventCount: anomalies.length,
      improvementCount: improvements.length,
      reviewProgress: store.statusCounts(scenario),
    },
    buildings,
    activityEffect,
    highlights,
    privacyNote:
      "周报止步于宿舍楼栋级聚合（原型仿真数据），不含学生、寝室门牌或设备身份标识。",
  };
}

export function buildStudentWeeklyReport(
  scenario: ScenarioId,
  store: RuntimeStore,
  userId: string,
) {
  const dorms = getAdminDorms(scenario);
  const own = dorms.find((dorm) => dorm.dormId === STUDENT_DORM_ID);
  if (own === undefined) {
    throw new Error(`仿真数据缺少演示学生所在宿舍楼：${STUDENT_DORM_ID}`);
  }
  const events = store.listEvents({ scenario });
  const ownImprovement = events.find(
    (event) => event.dormId === own.dormId && event.kind === "improvement",
  );
  const improvementPercent =
    ownImprovement === undefined
      ? null
      : round1((1 - own.weekKwh / own.baselineWeekKwh) * 100);

  const basePoints = getStudentPoints(scenario);
  const earned = store.earnedPoints(userId, scenario);
  const tasks = overlaidTaskItems(scenario, userId, store);
  const weeklyEarnedPoints = basePoints.weeklyEarned + earned;
  const pointsBalance = basePoints.balance + earned;

  const totalWeekKwh = dorms.reduce((sum, dorm) => sum + dorm.weekKwh, 0);
  const totalBaselineWeekKwh = dorms.reduce(
    (sum, dorm) => sum + dorm.baselineWeekKwh,
    0,
  );

  const board = getChallengeBoard(scenario);
  const highlights = [
    `本周${own.dormName}累计用电 ${own.weekKwh} kWh，相对自身周基线变化 ${own.weekChangePercent}%。`,
    ownImprovement === undefined
      ? "本周未达到 8% 的自身改善阈值，可从待办节能任务开始。"
      : `相对自身周基线改善约 ${improvementPercent}%，已记录节能改善并授予低碳积分。`,
    `本周获得低碳积分 ${weeklyEarnedPoints} 分，当前余额 ${pointsBalance} 分。`,
  ];

  return {
    audience: "student" as const,
    audienceLabel: "学生端（本人宿舍楼 + 匿名校园聚合）",
    period: REPORT_WEEK,
    scenarioInfo: scenarioInfoOf(scenario),
    myDorm: {
      dormId: own.dormId,
      dormName: own.dormName,
      dormType: own.dormType,
      weekKwh: own.weekKwh,
      baselineWeekKwh: own.baselineWeekKwh,
      weekChangePercent: own.weekChangePercent,
      improvementRecorded: ownImprovement !== undefined,
      improvementPercent,
      estimatedCarbonKg: carbonKgOf(own.weekKwh),
      carbonFactorKgCo2PerKwh: CARBON_FACTOR_KG_CO2_PER_KWH,
      carbonBasis: CARBON_FACTOR_BASIS,
      status: own.status,
    },
    personal: {
      pointsBalance,
      weeklyEarnedPoints,
      completedTasks: tasks.filter((task) => task.status === "completed")
        .length,
      pendingTasks: tasks.filter((task) => task.status === "todo").length,
    },
    campusAnonymous: {
      participatingDormCount: dorms.length,
      improvedDormCount: events.filter(
        (event) => event.kind === "improvement",
      ).length,
      averageWeekChangePercent: round1(
        (totalWeekKwh / totalBaselineWeekKwh - 1) * 100,
      ),
      note: "校园聚合仅提供匿名楼栋级统计，不展示其他宿舍楼名称（默认匿名原则）。",
    },
    activityEffect:
      board === null
        ? null
        : {
            name: board.name,
            principle: board.principle,
            myAlias: board.myDorm.alias,
            improvementPercent: board.myDorm.improvementPercent,
            reachedGoal: board.myDorm.reachedGoal,
          },
    highlights,
    privacyNote:
      "学生周报仅包含本人宿舍楼与匿名校园聚合，不含其他宿舍楼名称或个人数据（原型仿真数据）。",
  };
}
