import type { FastifyInstance } from "fastify";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildApp } from "../src/app.js";
import { issueDemoToken } from "../src/demo-token.js";

const adminHeaders = {
  "x-demo-role": "admin",
  "x-demo-user-id": "admin-demo-001",
};

describe("演示登录与双通道鉴权", () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    app = await buildApp();
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
  });

  async function login(payload: Record<string, unknown>) {
    return app.inject({
      method: "POST",
      url: "/api/v1/auth/demo-login",
      payload,
    });
  }

  it("学生演示登录签发注明“演示令牌”的 Bearer 令牌", async () => {
    const response = await login({ role: "student" });
    const body = response.json();

    expect(response.statusCode).toBe(200);
    expect(body.simulation).toBe(true);
    expect(body.dataNature).toBe("原型仿真数据");
    expect(body.data.tokenType).toBe("Bearer");
    expect(body.data.token).toMatch(/^demo1\./);
    expect(body.data.role).toBe("student");
    expect(body.data.userId).toBe("student-demo-001");
    expect(body.data.note).toContain("演示令牌");
    expect(body.data.note).toContain("无真实账号与密码");
    expect(body.data.legacyHeaders).toEqual({
      "x-demo-role": "student",
      "x-demo-user-id": "student-demo-001",
    });
  });

  it("manager 角色别名规范化为 admin 并可访问管理端", async () => {
    const response = await login({
      role: "manager",
      userId: "manager-demo-007",
    });
    const body = response.json();

    expect(body.data.role).toBe("admin");
    expect(body.data.requestedRole).toBe("manager");
    expect(body.data.userId).toBe("manager-demo-007");

    const overview = await app.inject({
      method: "GET",
      url: "/api/v1/admin/overview",
      headers: { authorization: `Bearer ${body.data.token}` },
    });
    expect(overview.statusCode).toBe(200);
    expect(overview.json().simulation).toBe(true);
  });

  it("Bearer 通道与请求头通道返回一致的学生端数据", async () => {
    const token = (
      await login({ role: "student", userId: "student-demo-001" })
    ).json().data.token as string;

    const viaBearer = await app.inject({
      method: "GET",
      url: "/api/v1/student/dashboard?scenario=improving",
      headers: { authorization: `Bearer ${token}` },
    });
    const viaHeaders = await app.inject({
      method: "GET",
      url: "/api/v1/student/dashboard?scenario=improving",
      headers: {
        "x-demo-role": "student",
        "x-demo-user-id": "student-demo-001",
      },
    });

    expect(viaBearer.statusCode).toBe(200);
    expect(viaHeaders.statusCode).toBe(200);
    expect(viaBearer.json().data).toEqual(viaHeaders.json().data);
  });

  it("Bearer 令牌无权访问其他角色资源（403）", async () => {
    const token = (await login({ role: "student" })).json().data
      .token as string;
    const response = await app.inject({
      method: "GET",
      url: "/api/v1/admin/overview",
      headers: { authorization: `Bearer ${token}` },
    });

    expect(response.statusCode).toBe(403);
    expect(response.json().error.code).toBe("DEMO_ROLE_FORBIDDEN");
  });

  it("x-demo-role: manager 请求头同样视为管理角色（向后兼容扩展）", async () => {
    const response = await app.inject({
      method: "GET",
      url: "/api/v1/admin/overview",
      headers: {
        "x-demo-role": "manager",
        "x-demo-user-id": "manager-demo-001",
      },
    });
    expect(response.statusCode).toBe(200);
  });

  it("非法角色或 userId 的登录请求返回 400 校验错误", async () => {
    const badRole = await login({ role: "teacher" });
    const badUser = await login({ role: "student", userId: "a" });

    expect(badRole.statusCode).toBe(400);
    expect(badRole.json().error.code).toBe("VALIDATION_ERROR");
    expect(badUser.statusCode).toBe(400);
    expect(badUser.json().error.code).toBe("VALIDATION_ERROR");
  });

  it("伪造签名的令牌返回 401 DEMO_TOKEN_INVALID", async () => {
    const token = (await login({ role: "student" })).json().data
      .token as string;
    const tampered =
      token.slice(0, -2) + (token.endsWith("aa") ? "bb" : "aa");

    const response = await app.inject({
      method: "GET",
      url: "/api/v1/student/dashboard",
      headers: { authorization: `Bearer ${tampered}` },
    });

    expect(response.statusCode).toBe(401);
    expect(response.json().error.code).toBe("DEMO_TOKEN_INVALID");
  });

  it("过期令牌返回 401 DEMO_TOKEN_EXPIRED", async () => {
    const issued = issueDemoToken({
      role: "student",
      userId: "student-demo-001",
      ttlSeconds: 60,
      nowMs: Date.now() - 120_000,
    });

    const response = await app.inject({
      method: "GET",
      url: "/api/v1/student/dashboard",
      headers: { authorization: `Bearer ${issued.token}` },
    });

    expect(response.statusCode).toBe(401);
    expect(response.json().error.code).toBe("DEMO_TOKEN_EXPIRED");
  });

  it("非 Bearer 的 Authorization 返回 401", async () => {
    const response = await app.inject({
      method: "GET",
      url: "/api/v1/student/dashboard",
      headers: { authorization: "Token abc" },
    });

    expect(response.statusCode).toBe(401);
    expect(response.json().error.code).toBe("DEMO_TOKEN_INVALID");
  });

  it("登录签发写入审计日志（管理角色可查）", async () => {
    const audit = await app.inject({
      method: "GET",
      url: "/api/v1/audit-log?action=DEMO_LOGIN_ISSUED",
      headers: adminHeaders,
    });
    const body = audit.json();

    expect(audit.statusCode).toBe(200);
    expect(body.data.items.length).toBeGreaterThan(0);
    expect(
      body.data.items.every(
        (item: { action: string }) => item.action === "DEMO_LOGIN_ISSUED",
      ),
    ).toBe(true);
    expect(body.data.items[0].summary).toContain("演示令牌");
  });
});
