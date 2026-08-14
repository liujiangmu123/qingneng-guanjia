import type { FastifyInstance } from "fastify";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildApp } from "../src/app.js";

const studentHeaders = {
  "x-demo-role": "student",
  "x-demo-user-id": "student-demo-001",
};

const otherStudentHeaders = {
  "x-demo-role": "student",
  "x-demo-user-id": "student-demo-002",
};

const adminHeaders = {
  "x-demo-role": "admin",
  "x-demo-user-id": "admin-demo-001",
};

describe("低碳积分台账与任务完成", () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    app = await buildApp();
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
  });

  it("各场景台账期初 1270 且期末与场景余额一致", async () => {
    const cases: Array<[string, number]> = [
      ["normal", 1320],
      ["improving", 1440],
      ["challenge", 1400],
    ];

    for (const [scenario, balance] of cases) {
      const response = await app.inject({
        method: "GET",
        url: `/api/v1/students/student-demo-001/points-ledger?scenario=${scenario}`,
        headers: studentHeaders,
      });
      const body = response.json();

      expect(response.statusCode).toBe(200);
      expect(body.data.openingBalance).toBe(1270);
      expect(body.data.currentBalance).toBe(balance);
      expect(
        body.data.entries.every(
          (entry: { source: string }) => entry.source === "scenario-seed",
        ),
      ).toBe(true);

      let running = 1270;
      for (const entry of body.data.entries) {
        running += entry.points;
        expect(entry.balanceAfter).toBe(running);
      }
      expect(running).toBe(balance);
    }
  });

  it("学生只能查询本人台账，管理角色亦被拒", async () => {
    const mismatch = await app.inject({
      method: "GET",
      url: "/api/v1/students/student-demo-002/points-ledger",
      headers: studentHeaders,
    });
    const adminTry = await app.inject({
      method: "GET",
      url: "/api/v1/students/student-demo-001/points-ledger",
      headers: adminHeaders,
    });

    expect(mismatch.statusCode).toBe(403);
    expect(mismatch.json().error.code).toBe("LEDGER_SCOPE_FORBIDDEN");
    expect(mismatch.json().error.message).toContain("分级授权");
    expect(adminTry.statusCode).toBe(403);
    expect(adminTry.json().error.code).toBe("DEMO_ROLE_FORBIDDEN");
  });

  it("完成待办任务加积分、写台账并联动学生端视图", async () => {
    const completion = await app.inject({
      method: "POST",
      url: "/api/v1/tasks/task-004/complete",
      headers: studentHeaders,
    });
    const completionBody = completion.json();

    expect(completion.statusCode).toBe(200);
    expect(completionBody.data).toMatchObject({
      awardedPoints: 40,
      previousBalance: 1320,
      currentBalance: 1360,
    });
    expect(completionBody.data.task).toMatchObject({
      id: "task-004",
      status: "completed",
    });
    expect(completionBody.data.ledgerEntry.taskId).toBe("task-004");
    expect(completionBody.data.auditEntryId).toMatch(/^audit-\d{6}$/);

    const ledger = await app.inject({
      method: "GET",
      url: "/api/v1/students/student-demo-001/points-ledger",
      headers: studentHeaders,
    });
    const entries = ledger.json().data.entries;
    const last = entries[entries.length - 1];
    expect(ledger.json().data.currentBalance).toBe(1360);
    expect(last).toMatchObject({
      points: 40,
      balanceAfter: 1360,
      source: "task-completion",
      taskId: "task-004",
    });

    const tasks = await app.inject({
      method: "GET",
      url: "/api/v1/student/tasks?status=completed",
      headers: studentHeaders,
    });
    expect(
      tasks.json().data.items.map((item: { id: string }) => item.id),
    ).toContain("task-004");

    const dashboard = await app.inject({
      method: "GET",
      url: "/api/v1/student/dashboard",
      headers: studentHeaders,
    });
    expect(dashboard.json().data.pointsBalance).toBe(1360);
    expect(dashboard.json().data.pendingTasks).toBe(1);

    const points = await app.inject({
      method: "GET",
      url: "/api/v1/student/points",
      headers: studentHeaders,
    });
    const pointsBody = points.json();
    expect(pointsBody.data.balance).toBe(1360);
    expect(pointsBody.data.weeklyEarned).toBe(70);
    expect(pointsBody.data.history[0]).toMatchObject({
      points: 40,
      title: "完成任务：提交一条宿舍节能小建议",
    });
  });

  it("重复完成与预置已完成任务返回 409", async () => {
    const duplicate = await app.inject({
      method: "POST",
      url: "/api/v1/tasks/task-004/complete",
      headers: studentHeaders,
    });
    const preCompleted = await app.inject({
      method: "POST",
      url: "/api/v1/tasks/task-001/complete",
      headers: studentHeaders,
    });

    expect(duplicate.statusCode).toBe(409);
    expect(duplicate.json().error.code).toBe("TASK_ALREADY_COMPLETED");
    expect(preCompleted.statusCode).toBe(409);
    expect(preCompleted.json().error.code).toBe("TASK_ALREADY_COMPLETED");
  });

  it("未知任务返回 404", async () => {
    const response = await app.inject({
      method: "POST",
      url: "/api/v1/tasks/task-999/complete",
      headers: studentHeaders,
    });

    expect(response.statusCode).toBe(404);
    expect(response.json().error.code).toBe("TASK_NOT_FOUND");
  });

  it("任务完成按场景与用户隔离", async () => {
    const improvingLedger = await app.inject({
      method: "GET",
      url: "/api/v1/students/student-demo-001/points-ledger?scenario=improving",
      headers: studentHeaders,
    });
    expect(improvingLedger.json().data.currentBalance).toBe(1440);

    const otherLedger = await app.inject({
      method: "GET",
      url: "/api/v1/students/student-demo-002/points-ledger",
      headers: otherStudentHeaders,
    });
    expect(otherLedger.json().data.currentBalance).toBe(1320);

    const otherTasks = await app.inject({
      method: "GET",
      url: "/api/v1/student/tasks?status=todo",
      headers: otherStudentHeaders,
    });
    expect(
      otherTasks.json().data.items.map((item: { id: string }) => item.id),
    ).toContain("task-004");
  });
});
