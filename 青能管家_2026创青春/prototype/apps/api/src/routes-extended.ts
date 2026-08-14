import type { FastifyInstance } from "fastify";
import {
  DEMO_USER_ID_PATTERN,
  demoPrincipalOf,
  errorBody,
  requireDemoRole,
} from "./auth.js";
import { issueDemoToken } from "./demo-token.js";
import { buildPointsLedger, overlaidTaskItems } from "./ledger.js";
import {
  SCENARIO_IDS,
  simulated,
  type ScenarioId,
} from "./model.js";
import {
  buildManagerWeeklyReport,
  buildStudentWeeklyReport,
} from "./reports.js";
import {
  AUDIT_ACTIONS,
  EVENT_REVIEW_STATUSES,
  EVENT_REVIEW_STATUS_LABELS,
  EVENT_REVIEW_TRANSITIONS,
  type AuditAction,
  type EventReviewStatus,
  type RuntimeStore,
  type WorkflowEvent,
} from "./runtime-state.js";
import {
  DORM_IDS,
  STUDENT_DORM_ID,
  getStudentPoints,
  type DormId,
} from "./simulation.js";

/*
 * 升级新增端点：演示登录、事件复核工作流、审计日志、
 * 积分台账、任务完成、结构化周报。
 * 全部响应保持 simulation:true 与 dataNature 声明。
 */

const dualSecurity: Array<Record<string, readonly string[]>> = [
  { bearerAuth: [] },
  { demoRole: [], demoUser: [] },
];

const scenarioProperty = {
  type: "string",
  enum: SCENARIO_IDS,
  default: "normal",
  description: "确定性仿真场景（原型仿真数据）",
} as const;

const optionalScenarioProperty = {
  type: "string",
  enum: SCENARIO_IDS,
  description: "按仿真场景过滤（缺省表示全部场景）",
} as const;

/** 复核动作可选的目标状态（“待复核”是初始态，不能作为目标）。 */
const REVIEW_TARGET_STATUSES = [
  "confirmed-explainable",
  "field-followup",
  "closed",
] as const;

type ReviewTargetStatus = (typeof REVIEW_TARGET_STATUSES)[number];

interface DemoLoginBody {
  role: "student" | "admin" | "manager";
  userId?: string;
}

interface EventsQuery {
  scenario?: ScenarioId;
  status?: EventReviewStatus;
  dormId?: DormId;
}

interface ReviewParams {
  eventId: string;
}

interface ReviewBody {
  targetStatus: ReviewTargetStatus;
  note?: string;
}

interface AuditQuery {
  action?: AuditAction;
  limit?: number;
}

interface LedgerParams {
  studentId: string;
}

interface ScenarioOnlyQuery {
  scenario?: ScenarioId;
}

interface TaskParams {
  taskId: string;
}

interface WeeklyReportQuery {
  scenario?: ScenarioId;
  buildingId?: DormId;
}

function withReviewLabels(event: WorkflowEvent) {
  return {
    ...event,
    reviewStatusLabel: EVENT_REVIEW_STATUS_LABELS[event.reviewStatus],
    allowedNextStatuses: [...EVENT_REVIEW_TRANSITIONS[event.reviewStatus]],
  };
}

export async function registerExtendedRoutes(
  app: FastifyInstance,
  store: RuntimeStore,
): Promise<void> {
  app.post<{ Body: DemoLoginBody }>(
    "/api/v1/auth/demo-login",
    {
      schema: {
        tags: ["auth"],
        summary: "演示登录：内存签发演示令牌（无真实密码）",
        description:
          "按角色签发演示令牌（HMAC-SHA256，内存签发，无真实账号与密码）。" +
          "manager 是管理角色的别名，与 admin 等价。" +
          "获得令牌后可用 Authorization: Bearer 访问受保护接口，" +
          "也可继续使用 x-demo-role / x-demo-user-id 请求头通道（向后兼容）。",
        operationId: "postDemoLogin",
        body: {
          type: "object",
          additionalProperties: false,
          required: ["role"],
          properties: {
            role: {
              type: "string",
              enum: ["student", "manager", "admin"],
              description:
                "演示角色：student 学生；manager / admin 管理角色（等价）",
            },
            userId: {
              type: "string",
              pattern: DEMO_USER_ID_PATTERN,
              description:
                "可选的演示用户标识（3—64 位字母、数字、下划线或连字符）；缺省按角色生成",
            },
          },
        },
      },
    },
    async (request) => {
      const requestedRole = request.body.role;
      const role = requestedRole === "manager" ? "admin" : requestedRole;
      const userId =
        request.body.userId ??
        (role === "student" ? "student-demo-001" : "admin-demo-001");
      const issued = issueDemoToken({ role, userId });
      store.recordLogin({ role, userId, via: "login" }, requestedRole);
      return simulated({
        tokenType: "Bearer",
        token: issued.token,
        role,
        roleLabel:
          role === "student" ? "学生（本人视角）" : "管理角色（后勤/公寓管理演示）",
        requestedRole,
        userId,
        issuedAt: issued.issuedAt,
        expiresAt: issued.expiresAt,
        expiresInSeconds: issued.expiresInSeconds,
        usage: {
          authorizationHeader: `Bearer ${issued.token}`,
          note:
            "在 Authorization 请求头中携带上述值；也可继续使用 " +
            "x-demo-role / x-demo-user-id 请求头通道（向后兼容）。",
        },
        legacyHeaders: {
          "x-demo-role": role,
          "x-demo-user-id": userId,
        },
        note:
          "演示令牌：内存 HMAC-SHA256 签发，无真实账号与密码，" +
          "仅用于比赛演示的角色边界展示，不可用于生产系统。",
      });
    },
  );

  app.get<{ Querystring: EventsQuery }>(
    "/api/v1/events",
    {
      preHandler: requireDemoRole("admin"),
      schema: {
        tags: ["events"],
        summary: "事件复核工作台：列出规则事件（支持状态过滤）",
        description:
          "事件状态机：待复核 → 已确认可解释 / 转现场跟进 / 已关闭；" +
          "转现场跟进可再流转为已确认可解释或已关闭；已关闭为终态。" +
          "种子事件由 5 个确定性仿真场景推导，初始均为“待复核”。",
        operationId: "listWorkflowEvents",
        security: dualSecurity,
        querystring: {
          type: "object",
          additionalProperties: false,
          properties: {
            scenario: optionalScenarioProperty,
            status: {
              type: "string",
              enum: EVENT_REVIEW_STATUSES,
              description:
                "按复核状态过滤：pending-review 待复核 / confirmed-explainable 已确认可解释 / field-followup 转现场跟进 / closed 已关闭",
            },
            dormId: {
              type: "string",
              enum: DORM_IDS,
              description: "按宿舍楼过滤",
            },
          },
        },
      },
    },
    async (request) => {
      const { scenario, status, dormId } = request.query;
      const items = store
        .listEvents({
          ...(scenario === undefined ? {} : { scenario }),
          ...(status === undefined ? {} : { status }),
          ...(dormId === undefined ? {} : { dormId }),
        })
        .map(withReviewLabels);
      return simulated(
        {
          workflow: {
            name: "宿舍用能事件复核工作流",
            statuses: EVENT_REVIEW_STATUSES.map((value) => ({
              value,
              label: EVENT_REVIEW_STATUS_LABELS[value],
            })),
            transitions: EVENT_REVIEW_TRANSITIONS,
          },
          filters: {
            scenario: scenario ?? null,
            status: status ?? null,
            dormId: dormId ?? null,
          },
          statusCounts: store.statusCounts(scenario),
          count: items.length,
          items,
        },
        scenario,
      );
    },
  );

  app.post<{ Params: ReviewParams; Body: ReviewBody }>(
    "/api/v1/events/:eventId/review",
    {
      preHandler: requireDemoRole("admin"),
      schema: {
        tags: ["events"],
        summary: "复核事件：按状态机流转（仅管理角色）",
        description:
          "合法流转：待复核 → 已确认可解释 / 转现场跟进 / 已关闭；" +
          "转现场跟进 → 已确认可解释 / 已关闭；已确认可解释 → 已关闭。" +
          "每次流转写入复核历史与审计日志（体现“可审计”隐私原则）。",
        operationId: "reviewWorkflowEvent",
        security: dualSecurity,
        params: {
          type: "object",
          additionalProperties: false,
          required: ["eventId"],
          properties: {
            eventId: {
              type: "string",
              minLength: 3,
              maxLength: 120,
              pattern: "^[a-zA-Z0-9_-]+$",
              description: "工作流事件编号（见 GET /api/v1/events）",
            },
          },
        },
        body: {
          type: "object",
          additionalProperties: false,
          required: ["targetStatus"],
          properties: {
            targetStatus: {
              type: "string",
              enum: REVIEW_TARGET_STATUSES,
              description:
                "目标状态：confirmed-explainable 已确认可解释 / field-followup 转现场跟进 / closed 已关闭",
            },
            note: {
              type: "string",
              minLength: 1,
              maxLength: 500,
              description: "复核备注（写入复核历史与审计日志）",
            },
          },
        },
      },
    },
    async (request, reply) => {
      const principal = demoPrincipalOf(request);
      const { targetStatus, note } = request.body;
      const result = store.reviewEvent({
        eventId: request.params.eventId,
        targetStatus,
        ...(note === undefined ? {} : { note }),
        actor: {
          role: principal.role,
          userId: principal.userId,
          via: principal.via,
        },
      });

      if (result.outcome === "not-found") {
        return reply
          .status(404)
          .send(
            errorBody(
              request,
              "EVENT_NOT_FOUND",
              `未找到事件 ${request.params.eventId}；可先调用 GET /api/v1/events 查看事件编号。`,
            ),
          );
      }
      if (result.outcome === "invalid-transition") {
        const fromLabel =
          EVENT_REVIEW_STATUS_LABELS[result.event.reviewStatus];
        const allowedLabel =
          result.allowedTargets.length === 0
            ? "无（已关闭为终态）"
            : result.allowedTargets
                .map((status) => EVENT_REVIEW_STATUS_LABELS[status])
                .join("、");
        return reply.status(409).send(
          errorBody(
            request,
            "EVENT_INVALID_TRANSITION",
            `事件当前状态为「${fromLabel}」，不允许流转到「${EVENT_REVIEW_STATUS_LABELS[targetStatus]}」。允许的下一状态：${allowedLabel}。`,
            {
              from: result.event.reviewStatus,
              targetStatus,
              allowedTargets: result.allowedTargets,
            },
          ),
        );
      }

      return simulated(
        {
          event: withReviewLabels(result.event),
          transition: {
            from: result.transition.from,
            fromLabel: EVENT_REVIEW_STATUS_LABELS[result.transition.from],
            to: result.transition.to,
            toLabel: EVENT_REVIEW_STATUS_LABELS[result.transition.to],
          },
          note: note ?? null,
          auditEntryId: result.auditEntry.id,
        },
        result.event.scenario,
      );
    },
  );

  app.get<{ Querystring: AuditQuery }>(
    "/api/v1/audit-log",
    {
      preHandler: requireDemoRole("admin"),
      schema: {
        tags: ["audit"],
        summary: "审计日志：查看运行时操作留痕（仅管理角色）",
        description:
          "记录演示登录签发、事件复核与任务完成三类运行时操作，" +
          "按时间倒序返回；体现“可审计”隐私原则（原型演示）。",
        operationId: "listAuditLog",
        security: dualSecurity,
        querystring: {
          type: "object",
          additionalProperties: false,
          properties: {
            action: {
              type: "string",
              enum: AUDIT_ACTIONS,
              description:
                "按操作类型过滤：DEMO_LOGIN_ISSUED 演示登录 / EVENT_REVIEWED 事件复核 / TASK_COMPLETED 任务完成",
            },
            limit: {
              type: "integer",
              minimum: 1,
              maximum: 500,
              default: 100,
              description: "最多返回条数（最新优先）",
            },
          },
        },
      },
    },
    async (request) => {
      const { action, limit } = request.query;
      const result = store.listAudit({
        ...(action === undefined ? {} : { action }),
        limit: limit ?? 100,
      });
      return simulated({
        note:
          "演示审计日志：记录运行时的演示登录签发、事件复核与任务完成操作，" +
          "体现“可审计”隐私原则（原型演示，时间戳为真实操作时间）。",
        filters: { action: action ?? null, limit: limit ?? 100 },
        totalCount: result.totalCount,
        matchedCount: result.matchedCount,
        count: result.items.length,
        items: result.items,
      });
    },
  );

  app.get<{ Params: LedgerParams; Querystring: ScenarioOnlyQuery }>(
    "/api/v1/students/:studentId/points-ledger",
    {
      preHandler: requireDemoRole("student"),
      schema: {
        tags: ["student"],
        summary: "低碳积分台账：按场景生成的确定性流水（仅本人）",
        description:
          "台账 = 期初结转 + 场景预置流水（确定性仿真）+ 任务完成流水（运行时）。" +
          "分级授权：学生仅可查询本人台账，管理角色不可查看学生个人积分明细。",
        operationId: "getStudentPointsLedger",
        security: dualSecurity,
        params: {
          type: "object",
          additionalProperties: false,
          required: ["studentId"],
          properties: {
            studentId: {
              type: "string",
              pattern: DEMO_USER_ID_PATTERN,
              description: "演示学生标识（须与当前登录用户一致）",
            },
          },
        },
        querystring: {
          type: "object",
          additionalProperties: false,
          properties: {
            scenario: scenarioProperty,
          },
        },
      },
    },
    async (request, reply) => {
      const principal = demoPrincipalOf(request);
      const scenario = request.query.scenario ?? "normal";
      if (request.params.studentId !== principal.userId) {
        return reply
          .status(403)
          .send(
            errorBody(
              request,
              "LEDGER_SCOPE_FORBIDDEN",
              "分级授权：学生仅可查询本人的低碳积分台账（原型演示，不含其他学生数据）。",
            ),
          );
      }
      return simulated(
        buildPointsLedger(scenario, principal.userId, store),
        scenario,
      );
    },
  );

  app.post<{ Params: TaskParams; Querystring: ScenarioOnlyQuery }>(
    "/api/v1/tasks/:taskId/complete",
    {
      preHandler: requireDemoRole("student"),
      schema: {
        tags: ["student"],
        summary: "完成节能任务：加低碳积分并写入台账",
        description:
          "将当前场景下的待办任务标记为完成，按任务分值加低碳积分，" +
          "写入积分台账与审计日志。任务完成状态按用户与场景隔离（运行时演示状态）。",
        operationId: "completeStudentTask",
        security: dualSecurity,
        params: {
          type: "object",
          additionalProperties: false,
          required: ["taskId"],
          properties: {
            taskId: {
              type: "string",
              minLength: 3,
              maxLength: 64,
              pattern: "^[a-zA-Z0-9_-]+$",
              description: "任务编号（见 GET /api/v1/student/tasks）",
            },
          },
        },
        querystring: {
          type: "object",
          additionalProperties: false,
          properties: {
            scenario: scenarioProperty,
          },
        },
      },
    },
    async (request, reply) => {
      const principal = demoPrincipalOf(request);
      const scenario = request.query.scenario ?? "normal";
      const tasks = overlaidTaskItems(scenario, principal.userId, store);
      const task = tasks.find((item) => item.id === request.params.taskId);
      if (task === undefined) {
        return reply
          .status(404)
          .send(
            errorBody(
              request,
              "TASK_NOT_FOUND",
              `未找到任务 ${request.params.taskId}；可先调用 GET /api/v1/student/tasks 查看任务列表。`,
            ),
          );
      }
      if (task.status === "completed") {
        return reply
          .status(409)
          .send(
            errorBody(
              request,
              "TASK_ALREADY_COMPLETED",
              `任务「${task.title}」在当前场景下已是完成状态，不能重复领取积分。`,
            ),
          );
      }

      const previousBalance =
        getStudentPoints(scenario).balance +
        store.earnedPoints(principal.userId, scenario);
      const result = store.completeTask({
        userId: principal.userId,
        scenario,
        task: { id: task.id, title: task.title, points: task.points },
        actor: {
          role: principal.role,
          userId: principal.userId,
          via: principal.via,
        },
      });
      if (result.outcome === "already-completed") {
        return reply
          .status(409)
          .send(
            errorBody(
              request,
              "TASK_ALREADY_COMPLETED",
              `任务「${task.title}」已完成，不能重复领取积分。`,
            ),
          );
      }

      return simulated(
        {
          task: { ...task, status: "completed" },
          awardedPoints: task.points,
          previousBalance,
          currentBalance: previousBalance + task.points,
          ledgerEntry: result.ledgerEntry,
          auditEntryId: result.auditEntry.id,
          note:
            "完成任务获得低碳积分，已写入积分台账与审计日志" +
            "（运行时演示状态，随持久化配置保存）。",
        },
        scenario,
      );
    },
  );

  app.get<{ Querystring: WeeklyReportQuery }>(
    "/api/v1/reports/weekly",
    {
      preHandler: requireDemoRole("student", "admin"),
      schema: {
        tags: ["reports"],
        summary: "结构化周报：用电汇总、基线变化、事件与碳排估算",
        description:
          "管理角色返回宿舍楼栋级明细、校园汇总、复核进度与活动效果；" +
          "学生角色仅返回本人宿舍楼、匿名校园聚合与个人积分任务（分级授权、默认匿名）。" +
          "碳排按 0.4471 kgCO₂/kWh 估算口径折算。",
        operationId: "getWeeklyReport",
        security: dualSecurity,
        querystring: {
          type: "object",
          additionalProperties: false,
          properties: {
            scenario: scenarioProperty,
            buildingId: {
              type: "string",
              enum: DORM_IDS,
              description:
                "可选宿舍楼过滤；学生角色仅允许本人所在宿舍楼（dorm-1）",
            },
          },
        },
      },
    },
    async (request, reply) => {
      const principal = demoPrincipalOf(request);
      const scenario = request.query.scenario ?? "normal";
      const buildingId = request.query.buildingId;

      if (principal.role === "student") {
        if (buildingId !== undefined && buildingId !== STUDENT_DORM_ID) {
          return reply
            .status(403)
            .send(
              errorBody(
                request,
                "REPORT_SCOPE_FORBIDDEN",
                `分级授权：学生仅可查看本人所在宿舍楼（${STUDENT_DORM_ID}）的周报（原型演示）。`,
              ),
            );
        }
        return simulated(
          buildStudentWeeklyReport(scenario, store, principal.userId),
          scenario,
        );
      }

      return simulated(
        buildManagerWeeklyReport(scenario, store, buildingId),
        scenario,
      );
    },
  );
}
