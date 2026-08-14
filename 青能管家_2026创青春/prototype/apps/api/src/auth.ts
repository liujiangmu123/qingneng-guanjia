import type {
  FastifyInstance,
  FastifyReply,
  FastifyRequest,
} from "fastify";
import { verifyDemoToken } from "./demo-token.js";
import {
  SIMULATION_GENERATED_AT,
  type DemoPrincipal,
  type DemoRole,
} from "./model.js";

declare module "fastify" {
  interface FastifyRequest {
    demoPrincipal: DemoPrincipal | null;
  }
}

/** 演示用户标识规则：3—64 位字母、数字、下划线或连字符。 */
export const DEMO_USER_ID_PATTERN = "^[a-zA-Z0-9_-]{3,64}$";
const DEMO_USER_ID_REGEX = new RegExp(DEMO_USER_ID_PATTERN);

/**
 * 将对外角色名规范化为内部角色：
 * manager 是管理角色的别名（与 admin 等价），保持向后兼容。
 */
export function canonicalDemoRole(
  value: string | undefined,
): DemoRole | null {
  if (value === "student" || value === "admin") {
    return value;
  }
  if (value === "manager") {
    return "admin";
  }
  return null;
}

export function errorBody(
  request: FastifyRequest,
  code: string,
  message: string,
  details?: unknown,
) {
  return {
    simulation: true,
    generatedAt: SIMULATION_GENERATED_AT,
    error: {
      code,
      message,
      ...(details === undefined ? {} : { details }),
    },
    requestId: request.id,
  };
}

function headerValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export function registerDemoAuth(app: FastifyInstance): void {
  app.decorateRequest("demoPrincipal", null);
}

/** 读取已通过守卫注入的演示主体；未配置守卫时抛错（编程错误）。 */
export function demoPrincipalOf(request: FastifyRequest): DemoPrincipal {
  if (request.demoPrincipal === null) {
    throw new Error("演示主体未注入：该路由缺少 requireDemoRole 守卫。");
  }
  return request.demoPrincipal;
}

/**
 * 双通道演示鉴权守卫：
 * 1. Authorization: Bearer <演示令牌>（POST /api/v1/auth/demo-login 签发）；
 * 2. x-demo-role / x-demo-user-id 演示请求头（原通道，向后兼容）。
 * 两种通道均仅用于原型演示的角色边界展示，不是真实登录。
 */
export function requireDemoRole(...roles: DemoRole[]) {
  return async function demoRoleGuard(
    request: FastifyRequest,
    reply: FastifyReply,
  ): Promise<void> {
    const authorization = headerValue(request.headers.authorization);
    let principal: DemoPrincipal;

    if (authorization !== undefined && authorization.trim() !== "") {
      const match = /^Bearer\s+(\S+)$/i.exec(authorization.trim());
      const tokenValue = match?.[1];
      if (tokenValue === undefined) {
        await reply.status(401).send(
          errorBody(
            request,
            "DEMO_TOKEN_INVALID",
            "Authorization 请求头须使用 Bearer <演示令牌> 格式；演示令牌由 POST /api/v1/auth/demo-login 签发，仅用于原型演示。",
          ),
        );
        return;
      }
      const verification = verifyDemoToken(tokenValue);
      if (!verification.ok) {
        if (verification.reason === "expired") {
          await reply.status(401).send(
            errorBody(
              request,
              "DEMO_TOKEN_EXPIRED",
              "演示令牌已过期，请重新调用 POST /api/v1/auth/demo-login 获取新令牌（演示令牌，无真实账号体系）。",
            ),
          );
          return;
        }
        await reply.status(401).send(
          errorBody(
            request,
            "DEMO_TOKEN_INVALID",
            "演示令牌无效（格式或签名不正确）。演示令牌仅用于原型演示，不是真实登录凭证。",
          ),
        );
        return;
      }
      principal = {
        role: verification.payload.role,
        userId: verification.payload.userId,
        via: "bearer",
      };
    } else {
      const role = canonicalDemoRole(headerValue(request.headers["x-demo-role"]));
      const userId = headerValue(request.headers["x-demo-user-id"]);
      if (role === null || userId === undefined || !DEMO_USER_ID_REGEX.test(userId)) {
        await reply.status(401).send(
          errorBody(
            request,
            "DEMO_AUTH_REQUIRED",
            "请使用 Authorization: Bearer <演示令牌>（由 POST /api/v1/auth/demo-login 签发），或提供 x-demo-role（student / admin / manager）与合法的 x-demo-user-id（3—64 位字母、数字、下划线或连字符）。两种通道均仅用于原型演示，不是真实登录。",
          ),
        );
        return;
      }
      principal = { role, userId, via: "header" };
    }

    if (!roles.includes(principal.role)) {
      await reply.status(403).send(
        errorBody(
          request,
          "DEMO_ROLE_FORBIDDEN",
          `角色 ${principal.role} 无权访问该演示资源。`,
        ),
      );
      return;
    }

    request.demoPrincipal = principal;
  };
}
