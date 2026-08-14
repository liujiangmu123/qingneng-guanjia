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

describe("结构化周报", () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    app = await buildApp();
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
  });

  it("管理端周报汇总用电、碳排与复核进度（normal）", async () => {
    const response = await app.inject({
      method: "GET",
      url: "/api/v1/reports/weekly",
      headers: adminHeaders,
    });
    const body = response.json();

    expect(response.statusCode).toBe(200);
    expect(body.simulation).toBe(true);
    expect(body.data.audience).toBe("manager");
    expect(body.data.period).toMatchObject({
      startsAt: "2026-06-15",
      endsAt: "2026-06-21",
    });
    expect(body.data.summary).toMatchObject({
      dormCount: 5,
      totalWeekKwh: 42090,
      totalBaselineWeekKwh: 42100,
      carbonFactorKgCo2PerKwh: 0.4471,
      anomalyEventCount: 0,
      improvementCount: 0,
    });
    expect(body.data.summary.estimatedCarbonKg).toBeCloseTo(18818.44, 1);
    expect(body.data.summary.carbonBasis).toContain("甘肃");
    expect(body.data.summary.reviewProgress["pending-review"]).toBe(0);
    expect(body.data.buildings).toHaveLength(5);
    expect(body.data.privacyNote).toContain("楼栋级聚合");
  });

  it("管理端周报（challenge）：楼栋明细、改善记录与活动效果", async () => {
    const response = await app.inject({
      method: "GET",
      url: "/api/v1/reports/weekly?scenario=challenge",
      headers: adminHeaders,
    });
    const body = response.json();

    expect(body.data.summary.improvementCount).toBe(3);
    expect(body.data.summary.weekChangePercent).toBe(-6.8);
    expect(body.data.summary.reviewProgress["pending-review"]).toBe(3);

    const dorm1 = body.data.buildings.find(
      (item: { dormId: string }) => item.dormId === "dorm-1",
    );
    const dorm2 = body.data.buildings.find(
      (item: { dormId: string }) => item.dormId === "dorm-2",
    );
    expect(dorm1).toMatchObject({
      improvementRecorded: true,
      improvementPercent: 11.1,
    });
    expect(dorm2.improvementRecorded).toBe(false);
    expect(dorm2.improvementPercent).toBeNull();

    expect(body.data.activityEffect).toMatchObject({
      name: "低碳挑战周",
      status: "running",
      participantDormCount: 5,
      improvedDormCount: 3,
      estimatedSavedKwh: 2850,
    });
    expect(body.data.activityEffect.estimatedCarbonSavedKg).toBeCloseTo(
      1274.24,
      1,
    );
  });

  it("buildingId 过滤仅返回指定楼栋，非法楼栋返回 400", async () => {
    const response = await app.inject({
      method: "GET",
      url: "/api/v1/reports/weekly?scenario=challenge&buildingId=dorm-3",
      headers: adminHeaders,
    });
    const body = response.json();

    expect(body.data.focusBuildingId).toBe("dorm-3");
    expect(body.data.buildings).toHaveLength(1);
    expect(body.data.buildings[0]).toMatchObject({
      dormId: "dorm-3",
      improvementRecorded: true,
    });

    const invalid = await app.inject({
      method: "GET",
      url: "/api/v1/reports/weekly?buildingId=dorm-9",
      headers: adminHeaders,
    });
    expect(invalid.statusCode).toBe(400);
    expect(invalid.json().error.code).toBe("VALIDATION_ERROR");
  });

  it("学生周报仅含本人宿舍楼与匿名校园聚合（improving）", async () => {
    const response = await app.inject({
      method: "GET",
      url: "/api/v1/reports/weekly?scenario=improving",
      headers: studentHeaders,
    });
    const body = response.json();

    expect(response.statusCode).toBe(200);
    expect(body.data.audience).toBe("student");
    expect(body.data.buildings).toBeUndefined();
    expect(body.data.myDorm).toMatchObject({
      dormId: "dorm-1",
      dormName: "一号宿舍楼",
      weekKwh: 8000,
      improvementRecorded: true,
      improvementPercent: 13,
      carbonFactorKgCo2PerKwh: 0.4471,
    });
    expect(body.data.myDorm.estimatedCarbonKg).toBeCloseTo(3576.8, 1);
    expect(body.data.personal.weeklyEarnedPoints).toBe(150);
    expect(body.data.campusAnonymous).toMatchObject({
      participatingDormCount: 5,
      improvedDormCount: 1,
    });

    const serialized = JSON.stringify(body);
    expect(serialized).not.toContain("二号宿舍楼");
    expect(serialized).not.toContain("五号宿舍楼");
  });

  it("学生请求其他楼栋周报被拒，本人楼栋允许", async () => {
    const forbidden = await app.inject({
      method: "GET",
      url: "/api/v1/reports/weekly?buildingId=dorm-2",
      headers: studentHeaders,
    });
    const allowed = await app.inject({
      method: "GET",
      url: "/api/v1/reports/weekly?buildingId=dorm-1",
      headers: studentHeaders,
    });

    expect(forbidden.statusCode).toBe(403);
    expect(forbidden.json().error.code).toBe("REPORT_SCOPE_FORBIDDEN");
    expect(forbidden.json().error.message).toContain("分级授权");
    expect(allowed.statusCode).toBe(200);
  });

  it("学生周报联动运行时积分：完成任务后计入本周获得", async () => {
    const completion = await app.inject({
      method: "POST",
      url: "/api/v1/tasks/task-004/complete",
      headers: studentHeaders,
    });
    expect(completion.statusCode).toBe(200);

    const response = await app.inject({
      method: "GET",
      url: "/api/v1/reports/weekly",
      headers: studentHeaders,
    });
    const personal = response.json().data.personal;

    expect(personal.weeklyEarnedPoints).toBe(70);
    expect(personal.pointsBalance).toBe(1360);
    expect(personal.pendingTasks).toBe(1);
    expect(personal.completedTasks).toBe(3);
  });

  it("挑战周学生周报以匿名代号展示活动效果", async () => {
    const response = await app.inject({
      method: "GET",
      url: "/api/v1/reports/weekly?scenario=challenge",
      headers: studentHeaders,
    });
    const body = response.json();

    expect(body.data.activityEffect).toMatchObject({
      name: "低碳挑战周",
      myAlias: "六人间-01",
      reachedGoal: true,
    });
    expect(JSON.stringify(body.data.activityEffect)).not.toContain(
      "号宿舍楼",
    );
  });
});
