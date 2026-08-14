import type { FastifyInstance } from "fastify";
import { demoPrincipalOf, requireDemoRole } from "./auth.js";
import { overlaidTaskItems } from "./ledger.js";
import {
  CARBON_FACTOR_BASIS,
  CARBON_FACTOR_KG_CO2_PER_KWH,
  SCENARIO_IDS,
  SIMULATION_GENERATED_AT,
  simulated,
  type ScenarioId,
  type TaskStatus,
  type TrendRange,
} from "./model.js";
import {
  evaluateReading,
  evaluateReadings,
  RULE_DEFINITIONS,
} from "./rule-engine.js";
import {
  EVENT_REVIEW_STATUS_LABELS,
  workflowEventId,
  type RuntimeStore,
} from "./runtime-state.js";
import {
  expectedRulesForScenario,
  getAdminActivities,
  getAdminDorms,
  getAdminEvents,
  getAdminOverview,
  getDormReadings,
  getScenario,
  getStudentDashboard,
  getStudentPoints,
  getStudentTasks,
  getStudentTrend,
  listScenarios,
} from "./simulation.js";

interface ScenarioQuery {
  scenario?: ScenarioId;
}

interface TrendQuery extends ScenarioQuery {
  range?: TrendRange;
}

interface TaskQuery extends ScenarioQuery {
  status?: TaskStatus;
}

interface ScenarioParams {
  scenarioId: ScenarioId;
}

interface RuleEvaluationBody {
  dormId: string;
  dormName: string;
  dormType?: string;
  measuredAt: string;
  currentKw: number;
  baselineKw: number;
  capacityKw: number;
  sustainedMinutes: number;
  weekKwh: number;
  baselineWeekKwh: number;
}

const scenarioProperty = {
  type: "string",
  enum: SCENARIO_IDS,
  default: "normal",
  description: "确定性仿真场景（原型仿真数据）",
} as const;

const scenarioQuerySchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    scenario: scenarioProperty,
  },
} as const;

const demoSecurity: Array<Record<string, readonly string[]>> = [
  { bearerAuth: [] },
  { demoRole: [], demoUser: [] },
];

function scenarioOf(query: ScenarioQuery): ScenarioId {
  return query.scenario ?? "normal";
}

export async function registerRoutes(
  app: FastifyInstance,
  store: RuntimeStore,
): Promise<void> {
  app.get(
    "/api/v1/health",
    {
      schema: {
        tags: ["system"],
        summary: "服务健康检查",
        operationId: "getHealth",
      },
    },
    async () => ({
      simulation: true,
      generatedAt: SIMULATION_GENERATED_AT,
      status: "ok",
      service: "qingneng-guan-jia-api",
      storage: "deterministic-memory",
    }),
  );

  app.get(
    "/api/v1/version",
    {
      schema: {
        tags: ["system"],
        summary: "原型版本信息",
        operationId: "getVersion",
      },
    },
    async () => ({
      simulation: true,
      generatedAt: SIMULATION_GENERATED_AT,
      name: "青能管家 API 原型",
      version: "0.2.0",
      apiVersion: "v1",
    }),
  );

  app.get(
    "/api/v1/data-nature",
    {
      schema: {
        tags: ["system"],
        summary: "数据性质与能力边界声明",
        operationId: "getDataNature",
      },
    },
    async () =>
      simulated({
        nature: "deterministic-simulation",
        label: "原型仿真数据",
        containsRealMeterData: false,
        containsPersonalData: false,
        resetsOnRestart: true,
        operationalUseAllowed: false,
        scope:
          "仅覆盖 5 栋高校宿舍楼的确定性仿真数据，不含教学楼、图书馆、实验室等公共建筑。",
        statement:
          "全部数值为固定的比赛演示用原型仿真数据，不代表任何真实校园、宿舍楼、学生或真实用电，未接入任何学校真实能源管理系统。",
        authNature:
          "鉴权为演示令牌（内存 HMAC 签发）与演示请求头双通道，仅用于角色边界演示，不是真实账号体系。",
        auditNature:
          "审计日志与复核记录为运行时演示留痕（真实操作时间），体现“可审计”隐私原则，不含真实人员信息。",
        boundaries: [
          "只提供异常用电辅助识别与人工复核线索，不替代漏电保护器、空气开关或学校既有安全制度，不承诺防止火灾或杜绝事故。",
          "不从用电曲线推断具体电器，不判断人员是否在寝，不推断身份、健康或其他敏感行为。",
          "排行榜与对比默认使用匿名宿舍代号，仅在同类型宿舍间比较，并以自身改善为主。",
        ],
        carbonFactor: {
          kgCo2PerKwh: CARBON_FACTOR_KG_CO2_PER_KWH,
          basis: CARBON_FACTOR_BASIS,
        },
      }),
  );

  app.get(
    "/api/v1/scenarios",
    {
      schema: {
        tags: ["simulation"],
        summary: "列出 5 个确定性仿真场景",
        operationId: "listSimulationScenarios",
      },
    },
    async () => {
      const items = listScenarios();
      return simulated({
        defaultScenario: "normal",
        count: items.length,
        items,
      });
    },
  );

  app.get<{ Params: ScenarioParams }>(
    "/api/v1/scenarios/:scenarioId",
    {
      schema: {
        tags: ["simulation"],
        summary: "查看单个场景的宿舍楼读数与规则命中",
        operationId: "getSimulationScenario",
        params: {
          type: "object",
          additionalProperties: false,
          required: ["scenarioId"],
          properties: {
            scenarioId: {
              type: "string",
              enum: SCENARIO_IDS,
            },
          },
        },
      },
    },
    async (request) => {
      const scenarioId = request.params.scenarioId;
      const readings = getDormReadings(scenarioId);
      const matches = evaluateReadings(readings);
      return simulated(
        {
          scenario: getScenario(scenarioId),
          readings,
          expectedRules: expectedRulesForScenario(scenarioId),
          matchedRules: [...new Set(matches.map((item) => item.ruleCode))],
        },
        scenarioId,
      );
    },
  );

  app.get<{ Querystring: ScenarioQuery }>(
    "/api/v1/student/dashboard",
    {
      preHandler: requireDemoRole("student"),
      schema: {
        tags: ["student"],
        summary: "学生端用能首页（含低碳挑战周看板）",
        operationId: "getStudentDashboard",
        security: demoSecurity,
        querystring: scenarioQuerySchema,
      },
    },
    async (request) => {
      const scenario = scenarioOf(request.query);
      const principal = demoPrincipalOf(request);
      const dashboard = getStudentDashboard(scenario);
      const tasks = overlaidTaskItems(scenario, principal.userId, store);
      dashboard.pointsBalance += store.earnedPoints(principal.userId, scenario);
      dashboard.pendingTasks = tasks.filter(
        (task) => task.status === "todo",
      ).length;
      return simulated(dashboard, scenario);
    },
  );

  app.get<{ Querystring: TrendQuery }>(
    "/api/v1/student/trend",
    {
      preHandler: requireDemoRole("student"),
      schema: {
        tags: ["student"],
        summary: "学生端用能走势",
        operationId: "getStudentTrend",
        security: demoSecurity,
        querystring: {
          type: "object",
          additionalProperties: false,
          properties: {
            scenario: scenarioProperty,
            range: {
              type: "string",
              enum: ["7d", "30d"],
              default: "7d",
            },
          },
        },
      },
    },
    async (request) => {
      const scenario = scenarioOf(request.query);
      const range = request.query.range ?? "7d";
      return simulated(getStudentTrend(scenario, range), scenario);
    },
  );

  app.get<{ Querystring: ScenarioQuery }>(
    "/api/v1/student/points",
    {
      preHandler: requireDemoRole("student"),
      schema: {
        tags: ["student"],
        summary: "学生端低碳积分账户",
        operationId: "getStudentPoints",
        security: demoSecurity,
        querystring: scenarioQuerySchema,
      },
    },
    async (request) => {
      const scenario = scenarioOf(request.query);
      const principal = demoPrincipalOf(request);
      const base = getStudentPoints(scenario);
      const runtimeEntries = store.runtimeLedgerFor(
        principal.userId,
        scenario,
      );
      const earned = runtimeEntries.reduce(
        (sum, entry) => sum + entry.points,
        0,
      );
      return simulated(
        {
          ...base,
          balance: base.balance + earned,
          weeklyEarned: base.weeklyEarned + earned,
          history: [
            ...runtimeEntries
              .slice()
              .reverse()
              .map((entry) => ({
                id: entry.id,
                title: entry.title,
                points: entry.points,
                occurredAt: entry.recordedAt,
              })),
            ...base.history,
          ],
        },
        scenario,
      );
    },
  );

  app.get<{ Querystring: TaskQuery }>(
    "/api/v1/student/tasks",
    {
      preHandler: requireDemoRole("student"),
      schema: {
        tags: ["student"],
        summary: "学生端宿舍节能任务",
        operationId: "getStudentTasks",
        security: demoSecurity,
        querystring: {
          type: "object",
          additionalProperties: false,
          properties: {
            scenario: scenarioProperty,
            status: {
              type: "string",
              enum: ["all", "todo", "completed"],
              default: "all",
            },
          },
        },
      },
    },
    async (request) => {
      const scenario = scenarioOf(request.query);
      const status = request.query.status ?? "all";
      const principal = demoPrincipalOf(request);
      const base = getStudentTasks(scenario, "all");
      const items = overlaidTaskItems(scenario, principal.userId, store);
      return simulated(
        {
          scope: base.scope,
          status,
          items:
            status === "all"
              ? items
              : items.filter((task) => task.status === status),
        },
        scenario,
      );
    },
  );

  app.get<{ Querystring: ScenarioQuery }>(
    "/api/v1/admin/overview",
    {
      preHandler: requireDemoRole("admin"),
      schema: {
        tags: ["admin"],
        summary: "管理端宿舍用能总览",
        operationId: "getAdminOverview",
        security: demoSecurity,
        querystring: scenarioQuerySchema,
      },
    },
    async (request) => {
      const scenario = scenarioOf(request.query);
      const matches = evaluateReadings(getDormReadings(scenario));
      return simulated(getAdminOverview(scenario, matches), scenario);
    },
  );

  app.get<{ Querystring: ScenarioQuery }>(
    "/api/v1/admin/buildings",
    {
      preHandler: requireDemoRole("admin"),
      schema: {
        tags: ["admin"],
        summary: "宿舍楼栋级用能列表",
        description:
          "仅返回宿舍楼栋级聚合（原型仿真数据），不含学生、寝室门牌或设备身份标识。",
        operationId: "getAdminDorms",
        security: demoSecurity,
        querystring: scenarioQuerySchema,
      },
    },
    async (request) => {
      const scenario = scenarioOf(request.query);
      return simulated(
        {
          privacyScope: "仅宿舍楼栋级聚合，不含学生、寝室与设备标识",
          items: getAdminDorms(scenario),
        },
        scenario,
      );
    },
  );

  app.get<{ Querystring: ScenarioQuery }>(
    "/api/v1/admin/anomalies",
    {
      preHandler: requireDemoRole("admin"),
      schema: {
        tags: ["admin"],
        summary: "规则引擎异常提醒（人工复核线索）",
        operationId: "getAdminAnomalies",
        security: demoSecurity,
        querystring: scenarioQuerySchema,
      },
    },
    async (request) => {
      const scenario = scenarioOf(request.query);
      const items = evaluateReadings(getDormReadings(scenario)).filter(
        (item) => item.kind === "anomaly",
      );
      return simulated({ count: items.length, items }, scenario);
    },
  );

  app.get<{ Querystring: ScenarioQuery }>(
    "/api/v1/admin/events",
    {
      preHandler: requireDemoRole("admin"),
      schema: {
        tags: ["admin"],
        summary: "规则事件处理视图",
        operationId: "getAdminEvents",
        security: demoSecurity,
        querystring: scenarioQuerySchema,
      },
    },
    async (request) => {
      const scenario = scenarioOf(request.query);
      const matches = evaluateReadings(getDormReadings(scenario));
      const items = getAdminEvents(matches).map((item) => {
        const reviewEventId = workflowEventId(
          scenario,
          item.dormId,
          item.ruleCode,
        );
        const reviewStatus =
          store.getEvent(reviewEventId)?.reviewStatus ?? "pending-review";
        return {
          ...item,
          reviewEventId,
          reviewStatus,
          reviewStatusLabel: EVENT_REVIEW_STATUS_LABELS[reviewStatus],
        };
      });
      return simulated({ count: items.length, items }, scenario);
    },
  );

  app.get<{ Querystring: ScenarioQuery }>(
    "/api/v1/admin/activities",
    {
      preHandler: requireDemoRole("admin"),
      schema: {
        tags: ["admin"],
        summary: "校园低碳活动聚合",
        operationId: "getAdminActivities",
        security: demoSecurity,
        querystring: scenarioQuerySchema,
      },
    },
    async (request) => {
      const scenario = scenarioOf(request.query);
      return simulated({ items: getAdminActivities(scenario) }, scenario);
    },
  );

  app.get(
    "/api/v1/rules",
    {
      preHandler: requireDemoRole("admin"),
      schema: {
        tags: ["rules"],
        summary: "列出规则引擎定义",
        operationId: "listRuleDefinitions",
        security: demoSecurity,
      },
    },
    async () =>
      simulated({
        engine: "deterministic-threshold-v1",
        engineName: "宿舍用能确定性阈值规则引擎",
        items: RULE_DEFINITIONS,
      }),
  );

  app.post<{ Body: RuleEvaluationBody }>(
    "/api/v1/rules/evaluate",
    {
      preHandler: requireDemoRole("admin"),
      schema: {
        tags: ["rules"],
        summary: "对调用方提供的仿真读数做规则评估",
        description:
          "输入必须是仿真数据；本接口不做任何存储，输出仅为可解释的规则命中结果。",
        operationId: "evaluateSimulationReading",
        security: demoSecurity,
        body: {
          type: "object",
          additionalProperties: false,
          required: [
            "dormId",
            "dormName",
            "measuredAt",
            "currentKw",
            "baselineKw",
            "capacityKw",
            "sustainedMinutes",
            "weekKwh",
            "baselineWeekKwh",
          ],
          properties: {
            dormId: {
              type: "string",
              minLength: 1,
              maxLength: 64,
              pattern: "^[a-zA-Z0-9_-]+$",
            },
            dormName: {
              type: "string",
              minLength: 1,
              maxLength: 80,
            },
            dormType: {
              type: "string",
              minLength: 1,
              maxLength: 40,
              default: "宿舍楼",
            },
            measuredAt: {
              type: "string",
              format: "date-time",
            },
            currentKw: {
              type: "number",
              minimum: 0,
              maximum: 100000,
            },
            baselineKw: {
              type: "number",
              exclusiveMinimum: 0,
              maximum: 100000,
            },
            capacityKw: {
              type: "number",
              exclusiveMinimum: 0,
              maximum: 100000,
            },
            sustainedMinutes: {
              type: "integer",
              minimum: 0,
              maximum: 1440,
            },
            weekKwh: {
              type: "number",
              minimum: 0,
              maximum: 1000000,
            },
            baselineWeekKwh: {
              type: "number",
              exclusiveMinimum: 0,
              maximum: 1000000,
            },
          },
        },
      },
    },
    async (request) => {
      const { dormType, ...rest } = request.body;
      const matches = evaluateReading({
        ...rest,
        dormType: dormType ?? "宿舍楼",
      });
      return simulated({
        inputNature: "caller-supplied-simulation",
        note: "对调用方提供的仿真读数进行规则评估，不做任何存储（原型仿真数据）。",
        count: matches.length,
        matches,
      });
    },
  );
}
