import type { FastifyInstance } from "fastify";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildApp } from "../src/app.js";

const studentHeaders = {
  "x-demo-role": "student",
  "x-demo-user-id": "student-demo-001",
};

const adminHeaders = {
  "x-demo-role": "admin",
  "x-demo-user-id": "admin-demo-001",
};

describe("青能管家宿舍用能仿真 API", () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    app = await buildApp();
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
  });

  it("健康检查与数据性质声明标注原型仿真数据", async () => {
    const health = await app.inject({
      method: "GET",
      url: "/api/v1/health",
    });
    const nature = await app.inject({
      method: "GET",
      url: "/api/v1/data-nature",
    });
    const natureBody = nature.json();

    expect(health.statusCode).toBe(200);
    expect(health.json()).toMatchObject({ simulation: true, status: "ok" });
    expect(natureBody).toMatchObject({
      simulation: true,
      dataNature: "原型仿真数据",
      data: {
        nature: "deterministic-simulation",
        containsRealMeterData: false,
        containsPersonalData: false,
      },
    });
    expect(natureBody.data.statement).toContain("原型仿真数据");
    expect(natureBody.data.scope).toContain("宿舍楼");
    expect(natureBody.data.carbonFactor.kgCo2PerKwh).toBe(0.4471);
    expect(natureBody.data.carbonFactor.basis).toContain("甘肃");
  });

  it("返回仿真标记响应头与 CORS 配置", async () => {
    const response = await app.inject({
      method: "GET",
      url: "/api/v1/health",
      headers: {
        origin: "http://localhost:5173",
      },
    });

    expect(response.headers["x-simulation"]).toBe("true");
    expect(response.headers["access-control-allow-origin"]).toBe(
      "http://localhost:5173",
    );
    expect(response.headers["access-control-expose-headers"]).toContain(
      "x-simulation",
    );
  });

  it("列出与 project-facts 一致的 5 个中文场景", async () => {
    const response = await app.inject({
      method: "GET",
      url: "/api/v1/scenarios",
    });
    const body = response.json();

    expect(response.statusCode).toBe(200);
    expect(body.data.count).toBe(5);
    expect(body.data.defaultScenario).toBe("normal");
    expect(
      body.data.items.map((item: { id: string }) => item.id),
    ).toEqual(["normal", "evening-high", "late-night", "improving", "challenge"]);
    expect(
      body.data.items.map((item: { name: string }) => item.name),
    ).toEqual([
      "正常宿舍",
      "晚间持续高负荷",
      "深夜异常持续负荷",
      "节能改善",
      "低碳挑战周",
    ]);
  });

  it("场景详情返回 5 栋中文宿舍楼与命中规则", async () => {
    const response = await app.inject({
      method: "GET",
      url: "/api/v1/scenarios/evening-high",
    });
    const body = response.json();

    expect(response.statusCode).toBe(200);
    expect(body.scenario).toBe("evening-high");
    expect(body.data.readings).toHaveLength(5);
    expect(
      body.data.readings.map((item: { dormName: string }) => item.dormName),
    ).toEqual([
      "一号宿舍楼",
      "二号宿舍楼",
      "三号宿舍楼",
      "四号宿舍楼",
      "五号宿舍楼",
    ]);
    expect(body.data.expectedRules).toEqual(["EVENING_SUSTAINED_HIGH"]);
    expect(body.data.matchedRules).toEqual(["EVENING_SUSTAINED_HIGH"]);
  });

  it("保留学生/管理端角色请求头的访问边界", async () => {
    const unauthenticated = await app.inject({
      method: "GET",
      url: "/api/v1/student/dashboard",
    });
    const wrongRole = await app.inject({
      method: "GET",
      url: "/api/v1/admin/overview",
      headers: studentHeaders,
    });
    const authorized = await app.inject({
      method: "GET",
      url: "/api/v1/admin/overview",
      headers: adminHeaders,
    });

    expect(unauthenticated.statusCode).toBe(401);
    expect(unauthenticated.json()).toMatchObject({
      simulation: true,
      error: { code: "DEMO_AUTH_REQUIRED" },
    });
    expect(wrongRole.statusCode).toBe(403);
    expect(wrongRole.json()).toMatchObject({
      simulation: true,
      error: { code: "DEMO_ROLE_FORBIDDEN" },
    });
    expect(authorized.statusCode).toBe(200);
    expect(authorized.json().simulation).toBe(true);
  });

  it("学生端首页使用甘肃电力排放因子并展示本宿舍数据", async () => {
    const response = await app.inject({
      method: "GET",
      url: "/api/v1/student/dashboard?scenario=improving",
      headers: studentHeaders,
    });
    const body = response.json();

    expect(response.statusCode).toBe(200);
    expect(body.data.dorm.dormName).toBe("一号宿舍楼");
    expect(body.data.dorm.status).toBe("improved");
    expect(body.data.dorm.weeklyImprovementPercent).toBe(13);
    expect(body.data.today.carbonFactorKgCo2PerKwh).toBe(0.4471);
    expect(body.data.today.carbonBasis).toContain("甘肃");
    expect(body.data.scenarioInfo.message).toBe(
      "本周相对自身合理基线改善，获得低碳积分。",
    );
  });

  it("低碳挑战周看板匿名展示同类型宿舍对比", async () => {
    const challenge = await app.inject({
      method: "GET",
      url: "/api/v1/student/dashboard?scenario=challenge",
      headers: studentHeaders,
    });
    const normal = await app.inject({
      method: "GET",
      url: "/api/v1/student/dashboard?scenario=normal",
      headers: studentHeaders,
    });
    const board = challenge.json().data.challenge;

    expect(board).not.toBeNull();
    expect(board.principle).toContain("匿名");
    expect(board.myDorm).toMatchObject({
      alias: "六人间-01",
      improvementPercent: 11.1,
      reachedGoal: true,
    });
    expect(board.groups.map((group: { dormType: string }) => group.dormType))
      .toEqual(["六人间", "四人间"]);
    const aliases = board.groups.flatMap(
      (group: { entries: Array<{ alias: string }> }) =>
        group.entries.map((entry) => entry.alias),
    );
    for (const alias of aliases) {
      expect(alias).not.toContain("号宿舍楼");
    }
    expect(normal.json().data.challenge).toBeNull();
  });

  it("学生端走势、积分、任务均返回仿真标注", async () => {
    const urls = [
      "/api/v1/student/trend?range=7d&scenario=improving",
      "/api/v1/student/points?scenario=challenge",
      "/api/v1/student/tasks?status=todo",
    ];

    for (const url of urls) {
      const response = await app.inject({
        method: "GET",
        url,
        headers: studentHeaders,
      });
      const body = response.json();
      expect(response.statusCode).toBe(200);
      expect(body.simulation).toBe(true);
      expect(body.dataNature).toBe("原型仿真数据");
    }
  });

  it("晚间持续高负荷场景在管理端产生对应异常提醒", async () => {
    const response = await app.inject({
      method: "GET",
      url: "/api/v1/admin/anomalies?scenario=evening-high",
      headers: adminHeaders,
    });
    const body = response.json();

    expect(response.statusCode).toBe(200);
    expect(body.data.count).toBe(1);
    expect(body.data.items[0]).toMatchObject({
      ruleCode: "EVENING_SUSTAINED_HIGH",
      dormId: "dorm-1",
      dormName: "一号宿舍楼",
      currentValue: 132,
      baselineValue: 95,
      sustainedMinutes: 65,
    });
    expect(body.data.items[0].reviewNote).toContain("人工复核");
    expect(body.data.items[0].reviewNote).toContain("不推断具体电器");
  });

  it("深夜异常场景仅输出人工复核线索，正常场景无异常", async () => {
    const lateNight = await app.inject({
      method: "GET",
      url: "/api/v1/admin/anomalies?scenario=late-night",
      headers: adminHeaders,
    });
    const normal = await app.inject({
      method: "GET",
      url: "/api/v1/admin/anomalies?scenario=normal",
      headers: adminHeaders,
    });
    const lateNightBody = lateNight.json();

    expect(lateNightBody.data.count).toBe(1);
    expect(lateNightBody.data.items[0]).toMatchObject({
      ruleCode: "LATE_NIGHT_PERSISTENT",
      dormId: "dorm-1",
      currentValue: 78,
      baselineValue: 42,
      sustainedMinutes: 85,
    });
    expect(lateNightBody.data.items[0].reviewNote).toContain(
      "不替代漏电保护器",
    );
    expect(normal.json().data.count).toBe(0);
  });

  it("节能改善与挑战周场景在事件视图中记录改善", async () => {
    const improving = await app.inject({
      method: "GET",
      url: "/api/v1/admin/events?scenario=improving",
      headers: adminHeaders,
    });
    const challenge = await app.inject({
      method: "GET",
      url: "/api/v1/admin/events?scenario=challenge",
      headers: adminHeaders,
    });
    const improvingBody = improving.json();
    const challengeBody = challenge.json();

    expect(improvingBody.data.count).toBe(1);
    expect(improvingBody.data.items[0]).toMatchObject({
      ruleCode: "IMPROVEMENT_RECORDED",
      kind: "improvement",
      state: "recognized",
      dormId: "dorm-1",
    });
    expect(challengeBody.data.count).toBe(3);
    expect(
      challengeBody.data.items.every(
        (item: { ruleCode: string }) =>
          item.ruleCode === "IMPROVEMENT_RECORDED",
      ),
    ).toBe(true);
  });

  it("挑战周活动聚合展示节电量与碳减排估算", async () => {
    const response = await app.inject({
      method: "GET",
      url: "/api/v1/admin/activities?scenario=challenge",
      headers: adminHeaders,
    });
    const activity = response.json().data.items[0];

    expect(activity).toMatchObject({
      name: "低碳挑战周",
      status: "running",
      participantDormCount: 5,
      improvedDormCount: 3,
      estimatedSavedKwh: 2850,
    });
    expect(activity.estimatedCarbonSavedKg).toBeCloseTo(1274.235, 2);
    expect(activity.carbonBasis).toContain("甘肃");
  });

  it("非法参数返回稳定的校验错误信封", async () => {
    const response = await app.inject({
      method: "GET",
      url: "/api/v1/student/trend?range=year",
      headers: studentHeaders,
    });

    expect(response.statusCode).toBe(400);
    expect(response.json()).toMatchObject({
      simulation: true,
      error: { code: "VALIDATION_ERROR" },
    });
  });

  it("规则评估接口对调用方仿真读数返回可解释结果", async () => {
    const response = await app.inject({
      method: "POST",
      url: "/api/v1/rules/evaluate",
      headers: adminHeaders,
      payload: {
        dormId: "demo-dorm",
        dormName: "演示宿舍楼",
        measuredAt: "2026-06-16T01:30:00+08:00",
        currentKw: 90,
        baselineKw: 50,
        capacityKw: 200,
        sustainedMinutes: 60,
        weekKwh: 9000,
        baselineWeekKwh: 9000,
      },
    });
    const body = response.json();

    expect(response.statusCode).toBe(200);
    expect(body.data.count).toBe(1);
    expect(body.data.matches[0]).toMatchObject({
      ruleCode: "LATE_NIGHT_PERSISTENT",
      currentValue: 90,
      baselineValue: 50,
      sustainedMinutes: 60,
    });
    expect(body.data.matches[0].explanation).toContain("90 kW");
    expect(body.data.matches[0].explanation).toContain("50 kW");
  });

  it("发布标注为仿真的 OpenAPI 文档", async () => {
    const response = await app.inject({
      method: "GET",
      url: "/api/v1/openapi",
    });
    const body = response.json();

    expect(response.statusCode).toBe(200);
    expect(body.simulation).toBe(true);
    expect(body.data.document["x-simulation"]).toBe(true);
    expect(body.data.document.paths).toHaveProperty(
      "/api/v1/student/dashboard",
    );
    expect(body.data.document.info.title).toContain("青能管家");
  });
});
