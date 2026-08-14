import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import {
  SCENARIO_IDS,
  type DemoRole,
  type RuleCode,
  type ScenarioId,
} from "./model.js";
import { evaluateReadings } from "./rule-engine.js";
import { getAdminEvents, getDormReadings } from "./simulation.js";

/*
 * 运行时状态存储（内存为主，可选 JSON 文件持久化）
 *
 * 管理三类运行时演示状态：
 * 1. 事件复核工作流：待复核 → 已确认可解释 / 转现场跟进 / 已关闭；
 * 2. 任务完成与积分台账的运行时流水；
 * 3. 审计日志（体现“可审计”隐私原则：管理端复核等操作留痕）。
 *
 * 初始状态完全由确定性仿真场景推导（种子事件全部为“待复核”，
 * 无任何审计与流水记录）；运行时变更的时间戳为真实操作时间，
 * 属于演示操作留痕，不属于仿真业务数值。
 */

export const EVENT_REVIEW_STATUSES = [
  "pending-review",
  "confirmed-explainable",
  "field-followup",
  "closed",
] as const;

export type EventReviewStatus = (typeof EVENT_REVIEW_STATUSES)[number];

export const EVENT_REVIEW_STATUS_LABELS: Record<EventReviewStatus, string> = {
  "pending-review": "待复核",
  "confirmed-explainable": "已确认可解释",
  "field-followup": "转现场跟进",
  closed: "已关闭",
};

/** 事件状态机：键为当前状态，值为允许流转到的下一状态集合。 */
export const EVENT_REVIEW_TRANSITIONS: Record<
  EventReviewStatus,
  readonly EventReviewStatus[]
> = {
  "pending-review": ["confirmed-explainable", "field-followup", "closed"],
  "confirmed-explainable": ["closed"],
  "field-followup": ["confirmed-explainable", "closed"],
  closed: [],
};

export const AUDIT_ACTIONS = [
  "DEMO_LOGIN_ISSUED",
  "EVENT_REVIEWED",
  "TASK_COMPLETED",
] as const;

export type AuditAction = (typeof AUDIT_ACTIONS)[number];

/** 操作者：via=login 表示登录签发本身（此时尚无既有凭证）。 */
export interface RuntimeActor {
  role: DemoRole;
  userId: string;
  via: "bearer" | "header" | "login";
}

export interface ReviewHistoryEntry {
  sequence: number;
  from: EventReviewStatus;
  to: EventReviewStatus;
  note?: string;
  actor: RuntimeActor;
  /** 真实操作时间（运行时演示留痕，非仿真业务数值）。 */
  recordedAt: string;
}

export interface WorkflowEvent {
  /** 工作流事件编号，例如 evt-evening-high-dorm-1-evening_sustained_high。 */
  id: string;
  scenario: ScenarioId;
  /** 规则引擎输出的原始事件编号。 */
  ruleEventId: string;
  ruleCode: RuleCode;
  kind: "anomaly" | "improvement";
  severity: "medium" | "positive";
  title: string;
  dormId: string;
  dormName: string;
  measuredAt: string;
  window: string;
  currentValue: number;
  baselineValue: number;
  unit: "kW" | "kWh";
  deviationPercent: number;
  sustainedMinutes: number;
  explanation: string;
  reviewNote: string;
  owner: string;
  suggestedAction: string;
  reviewStatus: EventReviewStatus;
  reviewHistory: ReviewHistoryEntry[];
}

export interface AuditEntry {
  id: string;
  sequence: number;
  action: AuditAction;
  actor: RuntimeActor;
  targetType: "event" | "task" | "auth";
  targetId: string;
  scenario?: ScenarioId;
  /** 中文摘要，便于评审与演示时直接阅读。 */
  summary: string;
  details?: Record<string, unknown>;
  recordedAt: string;
}

export interface TaskCompletionRecord {
  sequence: number;
  userId: string;
  scenario: ScenarioId;
  taskId: string;
  title: string;
  points: number;
  ledgerEntryId: string;
  recordedAt: string;
}

export interface RuntimeLedgerEntry {
  id: string;
  sequence: number;
  userId: string;
  scenario: ScenarioId;
  taskId: string;
  title: string;
  points: number;
  recordedAt: string;
}

export interface EventFilter {
  scenario?: ScenarioId;
  status?: EventReviewStatus;
  dormId?: string;
}

interface PersistedState {
  version: 1;
  note: string;
  savedAt: string;
  sequence: number;
  events: Array<{
    id: string;
    reviewStatus: EventReviewStatus;
    reviewHistory: ReviewHistoryEntry[];
  }>;
  taskCompletions: TaskCompletionRecord[];
  runtimeLedger: RuntimeLedgerEntry[];
  auditLog: AuditEntry[];
}

export function workflowEventId(
  scenario: ScenarioId,
  dormId: string,
  ruleCode: RuleCode,
): string {
  return `evt-${scenario}-${dormId}-${ruleCode.toLowerCase()}`;
}

function pad6(sequence: number): string {
  return String(sequence).padStart(6, "0");
}

function isReviewStatus(value: unknown): value is EventReviewStatus {
  return (
    typeof value === "string" &&
    (EVENT_REVIEW_STATUSES as readonly string[]).includes(value)
  );
}

export class RuntimeStore {
  private readonly events = new Map<string, WorkflowEvent>();
  private readonly completions: TaskCompletionRecord[] = [];
  private readonly runtimeLedger: RuntimeLedgerEntry[] = [];
  private readonly auditLog: AuditEntry[] = [];
  private sequence = 0;

  constructor(private readonly filePath?: string) {
    this.seedEvents();
    if (this.filePath !== undefined) {
      this.loadFromFile();
    }
  }

  /** 由 5 个确定性场景推导种子事件，初始状态均为“待复核”。 */
  private seedEvents(): void {
    for (const scenario of SCENARIO_IDS) {
      const matches = evaluateReadings(getDormReadings(scenario));
      for (const item of getAdminEvents(matches)) {
        const { state: _legacyState, eventId, ...rest } = item;
        const id = workflowEventId(scenario, item.dormId, item.ruleCode);
        this.events.set(id, {
          id,
          scenario,
          ruleEventId: eventId,
          ...rest,
          reviewStatus: "pending-review",
          reviewHistory: [],
        });
      }
    }
  }

  private nextSequence(): number {
    this.sequence += 1;
    return this.sequence;
  }

  private appendAudit(input: {
    action: AuditAction;
    actor: RuntimeActor;
    targetType: AuditEntry["targetType"];
    targetId: string;
    scenario?: ScenarioId;
    summary: string;
    details?: Record<string, unknown>;
  }): AuditEntry {
    const sequence = this.nextSequence();
    const entry: AuditEntry = {
      id: `audit-${pad6(sequence)}`,
      sequence,
      action: input.action,
      actor: input.actor,
      targetType: input.targetType,
      targetId: input.targetId,
      ...(input.scenario === undefined ? {} : { scenario: input.scenario }),
      summary: input.summary,
      ...(input.details === undefined ? {} : { details: input.details }),
      recordedAt: new Date().toISOString(),
    };
    this.auditLog.push(entry);
    return entry;
  }

  listEvents(filter: EventFilter = {}): WorkflowEvent[] {
    const items: WorkflowEvent[] = [];
    for (const event of this.events.values()) {
      if (filter.scenario !== undefined && event.scenario !== filter.scenario) {
        continue;
      }
      if (filter.status !== undefined && event.reviewStatus !== filter.status) {
        continue;
      }
      if (filter.dormId !== undefined && event.dormId !== filter.dormId) {
        continue;
      }
      items.push(structuredClone(event));
    }
    return items;
  }

  getEvent(id: string): WorkflowEvent | undefined {
    const event = this.events.get(id);
    return event === undefined ? undefined : structuredClone(event);
  }

  statusCounts(scenario?: ScenarioId): Record<EventReviewStatus, number> {
    const counts = Object.fromEntries(
      EVENT_REVIEW_STATUSES.map((status) => [status, 0]),
    ) as Record<EventReviewStatus, number>;
    for (const event of this.events.values()) {
      if (scenario !== undefined && event.scenario !== scenario) {
        continue;
      }
      counts[event.reviewStatus] += 1;
    }
    return counts;
  }

  reviewEvent(input: {
    eventId: string;
    targetStatus: EventReviewStatus;
    note?: string;
    actor: RuntimeActor;
  }):
    | { outcome: "not-found" }
    | {
        outcome: "invalid-transition";
        event: WorkflowEvent;
        allowedTargets: EventReviewStatus[];
      }
    | {
        outcome: "ok";
        event: WorkflowEvent;
        transition: { from: EventReviewStatus; to: EventReviewStatus };
        auditEntry: AuditEntry;
      } {
    const event = this.events.get(input.eventId);
    if (event === undefined) {
      return { outcome: "not-found" };
    }
    const allowed = EVENT_REVIEW_TRANSITIONS[event.reviewStatus];
    if (!allowed.includes(input.targetStatus)) {
      return {
        outcome: "invalid-transition",
        event: structuredClone(event),
        allowedTargets: [...allowed],
      };
    }

    const from = event.reviewStatus;
    const sequence = this.nextSequence();
    event.reviewStatus = input.targetStatus;
    event.reviewHistory.push({
      sequence,
      from,
      to: input.targetStatus,
      ...(input.note === undefined ? {} : { note: input.note }),
      actor: input.actor,
      recordedAt: new Date().toISOString(),
    });

    const auditEntry = this.appendAudit({
      action: "EVENT_REVIEWED",
      actor: input.actor,
      targetType: "event",
      targetId: event.id,
      scenario: event.scenario,
      summary:
        `将事件 ${event.id}（${event.dormName} · ${event.title}）` +
        `由「${EVENT_REVIEW_STATUS_LABELS[from]}」变更为` +
        `「${EVENT_REVIEW_STATUS_LABELS[input.targetStatus]}」。`,
      details: {
        from,
        to: input.targetStatus,
        ...(input.note === undefined ? {} : { note: input.note }),
      },
    });
    this.save();
    return {
      outcome: "ok",
      event: structuredClone(event),
      transition: { from, to: input.targetStatus },
      auditEntry,
    };
  }

  completedTaskIds(userId: string, scenario: ScenarioId): Set<string> {
    const ids = new Set<string>();
    for (const completion of this.completions) {
      if (completion.userId === userId && completion.scenario === scenario) {
        ids.add(completion.taskId);
      }
    }
    return ids;
  }

  runtimeLedgerFor(userId: string, scenario: ScenarioId): RuntimeLedgerEntry[] {
    return this.runtimeLedger
      .filter((entry) => entry.userId === userId && entry.scenario === scenario)
      .map((entry) => structuredClone(entry));
  }

  earnedPoints(userId: string, scenario: ScenarioId): number {
    return this.runtimeLedger.reduce(
      (sum, entry) =>
        entry.userId === userId && entry.scenario === scenario
          ? sum + entry.points
          : sum,
      0,
    );
  }

  completeTask(input: {
    userId: string;
    scenario: ScenarioId;
    task: { id: string; title: string; points: number };
    actor: RuntimeActor;
  }):
    | { outcome: "already-completed"; completion: TaskCompletionRecord }
    | {
        outcome: "ok";
        completion: TaskCompletionRecord;
        ledgerEntry: RuntimeLedgerEntry;
        auditEntry: AuditEntry;
      } {
    const existing = this.completions.find(
      (completion) =>
        completion.userId === input.userId &&
        completion.scenario === input.scenario &&
        completion.taskId === input.task.id,
    );
    if (existing !== undefined) {
      return { outcome: "already-completed", completion: { ...existing } };
    }

    const sequence = this.nextSequence();
    const recordedAt = new Date().toISOString();
    const ledgerEntry: RuntimeLedgerEntry = {
      id: `ledger-r${pad6(sequence)}`,
      sequence,
      userId: input.userId,
      scenario: input.scenario,
      taskId: input.task.id,
      title: `完成任务：${input.task.title}`,
      points: input.task.points,
      recordedAt,
    };
    this.runtimeLedger.push(ledgerEntry);

    const completion: TaskCompletionRecord = {
      sequence,
      userId: input.userId,
      scenario: input.scenario,
      taskId: input.task.id,
      title: input.task.title,
      points: input.task.points,
      ledgerEntryId: ledgerEntry.id,
      recordedAt,
    };
    this.completions.push(completion);

    const auditEntry = this.appendAudit({
      action: "TASK_COMPLETED",
      actor: input.actor,
      targetType: "task",
      targetId: input.task.id,
      scenario: input.scenario,
      summary: `用户 ${input.userId} 完成任务「${input.task.title}」，+${input.task.points} 低碳积分。`,
      details: {
        taskId: input.task.id,
        points: input.task.points,
        ledgerEntryId: ledgerEntry.id,
      },
    });
    this.save();
    return {
      outcome: "ok",
      completion: { ...completion },
      ledgerEntry: { ...ledgerEntry },
      auditEntry,
    };
  }

  recordLogin(actor: RuntimeActor, requestedRole: string): AuditEntry {
    const entry = this.appendAudit({
      action: "DEMO_LOGIN_ISSUED",
      actor,
      targetType: "auth",
      targetId: actor.userId,
      summary:
        `签发演示令牌：角色 ${actor.role}` +
        (requestedRole === actor.role
          ? ""
          : `（请求角色别名 ${requestedRole}）`) +
        `，用户 ${actor.userId}。`,
      details: { requestedRole },
    });
    this.save();
    return entry;
  }

  listAudit(filter: { action?: AuditAction; limit?: number } = {}): {
    items: AuditEntry[];
    totalCount: number;
    matchedCount: number;
  } {
    const matched =
      filter.action === undefined
        ? this.auditLog
        : this.auditLog.filter((entry) => entry.action === filter.action);
    const limit = filter.limit ?? 100;
    const items = matched
      .slice(-limit)
      .reverse()
      .map((entry) => structuredClone(entry));
    return {
      items,
      totalCount: this.auditLog.length,
      matchedCount: matched.length,
    };
  }

  /** 从可选的持久化文件恢复运行时状态；文件损坏时静默忽略，保持确定性初始状态。 */
  private loadFromFile(): void {
    if (this.filePath === undefined || !existsSync(this.filePath)) {
      return;
    }
    try {
      const parsed = JSON.parse(
        readFileSync(this.filePath, "utf8"),
      ) as Partial<PersistedState>;
      if (parsed.version !== 1) {
        return;
      }
      if (Array.isArray(parsed.events)) {
        for (const saved of parsed.events) {
          const event = this.events.get(saved?.id ?? "");
          if (event !== undefined && isReviewStatus(saved.reviewStatus)) {
            event.reviewStatus = saved.reviewStatus;
            event.reviewHistory = Array.isArray(saved.reviewHistory)
              ? saved.reviewHistory
              : [];
          }
        }
      }
      if (Array.isArray(parsed.taskCompletions)) {
        this.completions.push(...parsed.taskCompletions);
      }
      if (Array.isArray(parsed.runtimeLedger)) {
        this.runtimeLedger.push(...parsed.runtimeLedger);
      }
      if (Array.isArray(parsed.auditLog)) {
        this.auditLog.push(...parsed.auditLog);
      }
      this.sequence =
        typeof parsed.sequence === "number" && Number.isFinite(parsed.sequence)
          ? parsed.sequence
          : 0;
    } catch {
      // 忽略损坏的状态文件：删除或修复后重启即可，初始状态保持确定性。
    }
  }

  /** 将运行时变更写入持久化文件（未配置文件路径时仅保存在内存）。 */
  private save(): void {
    if (this.filePath === undefined) {
      return;
    }
    const state: PersistedState = {
      version: 1,
      note: "青能管家运行时演示状态（复核状态、任务完成、审计日志）。可安全删除，删除后恢复确定性初始状态。",
      savedAt: new Date().toISOString(),
      sequence: this.sequence,
      events: [...this.events.values()]
        .filter(
          (event) =>
            event.reviewStatus !== "pending-review" ||
            event.reviewHistory.length > 0,
        )
        .map((event) => ({
          id: event.id,
          reviewStatus: event.reviewStatus,
          reviewHistory: event.reviewHistory,
        })),
      taskCompletions: this.completions,
      runtimeLedger: this.runtimeLedger,
      auditLog: this.auditLog,
    };
    try {
      mkdirSync(dirname(this.filePath), { recursive: true });
      writeFileSync(this.filePath, JSON.stringify(state, null, 2), "utf8");
    } catch {
      // 持久化失败不影响演示：状态仍保留在内存中。
    }
  }
}
