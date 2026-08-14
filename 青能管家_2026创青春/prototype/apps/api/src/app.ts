import cors from "@fastify/cors";
import swagger from "@fastify/swagger";
import swaggerUi from "@fastify/swagger-ui";
import Fastify, {
  type FastifyError,
  type FastifyInstance,
} from "fastify";
import { registerDemoAuth } from "./auth.js";
import { SIMULATION_GENERATED_AT, simulated } from "./model.js";
import { registerExtendedRoutes } from "./routes-extended.js";
import { registerRoutes } from "./routes.js";
import { RuntimeStore } from "./runtime-state.js";

export interface BuildAppOptions {
  logger?: boolean;
  /**
   * 可选的运行时状态持久化文件（复核状态、任务完成、审计日志）。
   * 缺省仅保存在内存中，进程重启即恢复确定性初始状态。
   */
  runtimeStateFile?: string;
}

function corsOrigin(): true | string[] {
  const configured =
    process.env.CORS_ORIGINS ?? "http://localhost:5173,http://localhost:8081";
  const origins = configured
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
  return origins.includes("*") ? true : origins;
}

export async function buildApp(
  options: BuildAppOptions = {},
): Promise<FastifyInstance> {
  const app = Fastify({
    logger: options.logger ?? false,
    ajv: {
      customOptions: {
        allErrors: true,
        removeAdditional: false,
      },
    },
  });

  app.addHook("onSend", async (_request, reply, payload) => {
    reply.header("x-simulation", "true");
    return payload;
  });

  await app.register(cors, {
    origin: corsOrigin(),
    methods: ["GET", "POST", "OPTIONS"],
    allowedHeaders: [
      "authorization",
      "content-type",
      "x-demo-role",
      "x-demo-user-id",
      "x-request-id",
    ],
    exposedHeaders: ["x-simulation"],
  });

  await app.register(swagger, {
    openapi: {
      openapi: "3.1.0",
      info: {
        title: "青能管家仿真 API",
        version: "0.2.0",
        description:
          "仅用于比赛演示的原型仿真数据后端：仿真对象为 5 栋高校宿舍楼，" +
          "全部业务数值为确定性原型仿真数据，未接入任何真实电表或个人数据，" +
          "不用于真实监控、计费、告警或运行决策。" +
          "鉴权为演示令牌（POST /api/v1/auth/demo-login 内存签发）与演示请求头双通道，" +
          "均仅用于角色边界演示，不是真实账号体系。",
      },
      servers: [
        {
          url: process.env.API_PUBLIC_URL ?? "http://localhost:3000",
          description: "本地演示服务器",
        },
      ],
      tags: [
        { name: "system", description: "健康检查、版本与数据性质声明" },
        { name: "auth", description: "演示登录与演示令牌（无真实账号体系）" },
        { name: "simulation", description: "确定性仿真场景（原型仿真数据）" },
        { name: "student", description: "学生端视图（本人寝室与本宿舍楼）" },
        { name: "admin", description: "管理端视图（宿舍楼栋级聚合）" },
        { name: "events", description: "事件复核工作流（状态机 + 审计留痕）" },
        { name: "audit", description: "审计日志（“可审计”隐私原则演示）" },
        { name: "reports", description: "结构化周报（按角色分级授权）" },
        { name: "rules", description: "确定性规则引擎（可解释输出）" },
      ],
      components: {
        securitySchemes: {
          bearerAuth: {
            type: "http",
            scheme: "bearer",
            bearerFormat: "demo-hmac-v1",
            description:
              "演示令牌：由 POST /api/v1/auth/demo-login 内存签发（HMAC-SHA256），仅用于原型演示，不是真实登录凭证。",
          },
          demoRole: {
            type: "apiKey",
            in: "header",
            name: "x-demo-role",
            description:
              "仅用于原型演示的角色请求头：student / admin / manager（manager 为 admin 别名）",
          },
          demoUser: {
            type: "apiKey",
            in: "header",
            name: "x-demo-user-id",
            description: "仅用于原型演示的非真实用户标识",
          },
        },
      },
    },
  });

  await app.register(swaggerUi, {
    routePrefix: "/docs",
    staticCSP: true,
    uiConfig: {
      docExpansion: "list",
      deepLinking: true,
    },
  });

  registerDemoAuth(app);

  const store = new RuntimeStore(options.runtimeStateFile);

  app.setErrorHandler<FastifyError>(async (error, request, reply) => {
    const isValidation = error.validation !== undefined;
    const statusCode = isValidation
      ? 400
      : error.statusCode !== undefined &&
          error.statusCode >= 400 &&
          error.statusCode < 500
        ? error.statusCode
        : 500;

    if (statusCode >= 500) {
      request.log.error(error);
    }

    await reply.status(statusCode).send({
      simulation: true,
      generatedAt: SIMULATION_GENERATED_AT,
      error: {
        code: isValidation
          ? "VALIDATION_ERROR"
          : statusCode >= 500
            ? "INTERNAL_ERROR"
            : "REQUEST_ERROR",
        message: isValidation
          ? "请求未通过参数校验。"
          : statusCode >= 500
            ? "仿真服务暂时无法处理该请求。"
            : error.message,
        ...(isValidation ? { details: error.validation } : {}),
      },
      requestId: request.id,
    });
  });

  app.setNotFoundHandler(async (request, reply) => {
    await reply.status(404).send({
      simulation: true,
      generatedAt: SIMULATION_GENERATED_AT,
      error: {
        code: "NOT_FOUND",
        message: `未找到该仿真接口：${request.method} ${request.url}`,
      },
      requestId: request.id,
    });
  });

  app.get(
    "/",
    {
      schema: {
        hide: true,
      },
    },
    async () =>
      simulated({
        service: "青能管家仿真 API",
        documentation: "/docs",
        dataNature: "/api/v1/data-nature",
        demoLogin: "/api/v1/auth/demo-login",
      }),
  );

  await registerRoutes(app, store);
  await registerExtendedRoutes(app, store);

  app.get(
    "/api/v1/openapi",
    {
      schema: {
        tags: ["system"],
        summary: "获取 OpenAPI 文档",
        operationId: "getOpenApiDocument",
      },
    },
    async () => {
      const document = {
        ...app.swagger(),
        "x-simulation": true,
      };
      return simulated({
        note: "data.document 为 OpenAPI 文档；/docs 提供交互式界面。",
        document,
      });
    },
  );

  return app;
}
