import type { ScenarioId } from "./model.js";
import type { RuntimeStore } from "./runtime-state.js";
import { getStudentPoints, getStudentTasks } from "./simulation.js";

/*
 * 低碳积分台账
 *
 * 台账 = 确定性种子（期初结转 + 场景预置流水）+ 运行时流水（完成任务）。
 * 期初结转 1270 分与各场景预置流水相加后，恰好等于各场景的积分余额
 * （normal 1320 / improving 1440 / challenge 1400），构造函数内做不变量校验。
 */

export const LEDGER_OPENING_BALANCE = 1270;
export const LEDGER_OPENING_AS_OF = "2026-06-01T00:00:00+08:00";

export interface PointsLedgerEntry {
  id: string;
  occurredAt: string;
  title: string;
  points: number;
  balanceAfter: number;
  source: "scenario-seed" | "task-completion";
  sourceLabel: string;
  taskId?: string;
}

export interface OverlaidTaskItem {
  id: string;
  title: string;
  points: number;
  status: string;
  dueDate: string;
}

/** 学生任务列表叠加运行时完成记录（按用户与场景隔离）。 */
export function overlaidTaskItems(
  scenario: ScenarioId,
  userId: string,
  store: RuntimeStore,
): OverlaidTaskItem[] {
  const completed = store.completedTaskIds(userId, scenario);
  return getStudentTasks(scenario, "all").items.map((task) =>
    completed.has(task.id) ? { ...task, status: "completed" } : task,
  );
}

export function buildPointsLedger(
  scenario: ScenarioId,
  userId: string,
  store: RuntimeStore,
) {
  const base = getStudentPoints(scenario);
  const seeded = [...base.history].sort(
    (a, b) =>
      a.occurredAt.localeCompare(b.occurredAt) || a.id.localeCompare(b.id),
  );

  let balance = LEDGER_OPENING_BALANCE;
  const entries: PointsLedgerEntry[] = [];
  for (const item of seeded) {
    balance += item.points;
    entries.push({
      id: item.id,
      occurredAt: item.occurredAt,
      title: item.title,
      points: item.points,
      balanceAfter: balance,
      source: "scenario-seed",
      sourceLabel: "场景预置（确定性仿真流水）",
    });
  }
  if (balance !== base.balance) {
    throw new Error(
      `积分台账与场景余额不一致（确定性校验失败）：${balance} ≠ ${base.balance}`,
    );
  }

  for (const item of store.runtimeLedgerFor(userId, scenario)) {
    balance += item.points;
    entries.push({
      id: item.id,
      occurredAt: item.recordedAt,
      title: item.title,
      points: item.points,
      balanceAfter: balance,
      source: "task-completion",
      sourceLabel: "任务完成（运行时演示流水）",
      taskId: item.taskId,
    });
  }

  return {
    studentId: userId,
    scope: "仅本人低碳积分台账（原型仿真数据），不含其他学生数据。",
    openingBalance: LEDGER_OPENING_BALANCE,
    openingAsOf: LEDGER_OPENING_AS_OF,
    currentBalance: balance,
    level: base.level,
    entryCount: entries.length,
    entries,
    note:
      "台账由确定性仿真种子（期初结转与场景预置流水）与运行时演示流水（完成任务）组成；" +
      "低碳积分仅用于校园绿色激励，不涉及现金交易（原型仿真数据）。",
  };
}
