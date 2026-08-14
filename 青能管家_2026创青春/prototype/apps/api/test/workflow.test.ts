import type { FastifyInstance } from "fastify";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildApp } from "../src/app.js";

const adminHeaders = {
  "x-demo-role": "admin",
  "x-demo-user-id": "admin-demo-001",
};

const studentHeaders = {
  "x-demo-role": "student",
  "x-demo-user-id": "student-demo-001",
};

const EVENING_EVENT_ID = "evt-evening-high-dorm-1-evening_sustained_high";
const LATE_NIGHT_EVENT_ID = "evt-late-night-dorm-1-late_night_persistent";
const CHALLENGE_DORM1_EVENT_ID = "evt-challenge-dorm-1-improvement_recorded";

describe("事件复核工作流与审计日志", () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    app = await buildApp();
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
  });

  async function review(eventId: string, payload: Record<string, unknown>) {
    return app.inject({
      method: "POST",
      url: `/api/v1/events/${eventId}/review`,
      headers: adminHeaders,
      payload,
    });
  }

  it("确定性种子：默认列出 6 个待复核事件", async () => {
    const response = await app.inject({
      method: "GET",
      url: "/api/v1/events",
      headers: adminHeaders,
    });
    const body = response.json();

    expect(response.statusCode).toBe(200);
    expect(body.simulation).toBe(true);
    expect(body.data.count).toBe(6);
    expect(body.data.statusCounts["pending-review"]).toBe(6);
    expect(body.data.statusCounts.closed).toBe(0);
    const ids = body.data.items.map((item: { id: string }) => item.id);
    expect(ids).toContain(EVENING_EVENT_ID);
    expect(ids).toContain(LATE_NIGHT_EVENT_ID);
    expect(ids).toContain("evt-challenge-dorm-3-improvement_recorded");
    expect(
      body.data.items.every(
        (item: { reviewStatus: string; reviewStatusLabel: string }) =>
          item.reviewStatus === "pending-review" &&
          item.reviewStatusLabel === "待复核",
      ),
    ).toBe(true);
  });

  it("支持按场景、状态与宿舍楼过滤事件", async () => {
    const challenge = await app.inject({
      method: "GET",
      url: "/api/v1/events?scenario=challenge",
      headers: adminHeaders,
    });
    const closed = await app.inject({
      method: "GET",
      url: "/api/v1/events?status=closed",
      headers: adminHeaders,
    });
    const byDorm = await app.inject({
      method: "GET",
      url: "/api/v1/events?scenario=challenge&dormId=dorm-3",
      headers: adminHeaders,
    });

    expect(challenge.json().data.count).toBe(3);
    expect(closed.json().data.count).toBe(0);
    expect(byDorm.json().data.count).toBe(1);
    expect(byDorm.json().data.items[0].dormId).toBe("dorm-3");
  });

  it("待复核 → 已确认可解释：记录复核历史与操作者", async () => {
    const response = await review(EVENING_EVENT_ID, {
      targetStatus: "confirmed-explainable",
      note: "演示复核：确认为晚间集中使用大功率设备，可解释。",
    });
    const body = response.json();

    expect(response.statusCode).toBe(200);
    expect(body.data.event.reviewStatus).toBe("confirmed-explainable");
    expect(body.data.transition).toMatchObject({
      from: "pending-review",
      fromLabel: "待复核",
      to: "confirmed-explainable",
      toLabel: "已确认可解释",
    });
    expect(body.data.event.reviewHistory).toHaveLength(1);
    expect(body.data.event.reviewHistory[0]).toMatchObject({
      from: "pending-review",
      to: "confirmed-explainable",
      note: "演示复核：确认为晚间集中使用大功率设备，可解释。",
      actor: { role: "admin", userId: "admin-demo-001" },
    });
    expect(body.data.auditEntryId).toMatch(/^audit-\d{6}$/);
  });

  it("已确认可解释 → 已关闭合法；已关闭后禁止再流转（409）", async () => {
    const close = await review(EVENING_EVENT_ID, { targetStatus: "closed" });
    expect(close.statusCode).toBe(200);
    expect(close.json().data.event.reviewStatus).toBe("closed");

    const reopen = await review(EVENING_EVENT_ID, {
      targetStatus: "field-followup",
    });
    const body = reopen.json();

    expect(reopen.statusCode).toBe(409);
    expect(body.error.code).toBe("EVENT_INVALID_TRANSITION");
    expect(body.error.message).toContain("已关闭");
    expect(body.error.details.allowedTargets).toEqual([]);
  });

  it("待复核 → 转现场跟进 → 已确认可解释 的全链路", async () => {
    const followup = await review(LATE_NIGHT_EVENT_ID, {
      targetStatus: "field-followup",
      note: "转由宿舍楼值班人员按学校流程现场查看。",
    });
    expect(followup.statusCode).toBe(200);
    expect(followup.json().data.event.reviewStatus).toBe("field-followup");

    const confirm = await review(LATE_NIGHT_EVENT_ID, {
      targetStatus: "confirmed-explainable",
    });
    expect(confirm.statusCode).toBe(200);
    expect(confirm.json().data.event.reviewHistory).toHaveLength(2);
  });

  it("已确认可解释不允许再转现场跟进（非法流转）", async () => {
    const confirm = await review(CHALLENGE_DORM1_EVENT_ID, {
      targetStatus: "confirmed-explainable",
    });
    expect(confirm.statusCode).toBe(200);

    const invalid = await review(CHALLENGE_DORM1_EVENT_ID, {
      targetStatus: "field-followup",
    });
    const body = invalid.json();

    expect(invalid.statusCode).toBe(409);
    expect(body.error.code).toBe("EVENT_INVALID_TRANSITION");
    expect(body.error.details.allowedTargets).toEqual(["closed"]);
  });

  it("未知事件返回 404，非法目标状态返回 400", async () => {
    const notFound = await review("evt-unknown-event", {
      targetStatus: "closed",
    });
    const badStatus = await review(LATE_NIGHT_EVENT_ID, {
      targetStatus: "pending-review",
    });

    expect(notFound.statusCode).toBe(404);
    expect(notFound.json().error.code).toBe("EVENT_NOT_FOUND");
    expect(badStatus.statusCode).toBe(400);
    expect(badStatus.json().error.code).toBe("VALIDATION_ERROR");
  });

  it("学生角色无权访问事件列表、复核与审计日志", async () => {
    const list = await app.inject({
      method: "GET",
      url: "/api/v1/events",
      headers: studentHeaders,
    });
    const reviewTry = await app.inject({
      method: "POST",
      url: `/api/v1/events/${LATE_NIGHT_EVENT_ID}/review`,
      headers: studentHeaders,
      payload: { targetStatus: "closed" },
    });
    const audit = await app.inject({
      method: "GET",
      url: "/api/v1/audit-log",
      headers: studentHeaders,
    });

    expect(list.statusCode).toBe(403);
    expect(reviewTry.statusCode).toBe(403);
    expect(audit.statusCode).toBe(403);
    expect(audit.json().error.code).toBe("DEMO_ROLE_FORBIDDEN");
  });

  it("审计日志记录全部成功复核并支持按操作过滤", async () => {
    const response = await app.inject({
      method: "GET",
      url: "/api/v1/audit-log?action=EVENT_REVIEWED",
      headers: adminHeaders,
    });
    const body = response.json();

    expect(response.statusCode).toBe(200);
    expect(body.data.matchedCount).toBe(5);
    expect(
      body.data.items.every(
        (item: { action: string }) => item.action === "EVENT_REVIEWED",
      ),
    ).toBe(true);
    expect(body.data.items[0].summary).toContain("变更为");
    expect(body.data.items[0].actor).toMatchObject({
      role: "admin",
      userId: "admin-demo-001",
    });
    expect(body.data.note).toContain("可审计");
  });

  it("管理端事件视图携带复核状态富化且保留原有字段", async () => {
    const response = await app.inject({
      method: "GET",
      url: "/api/v1/admin/events?scenario=evening-high",
      headers: adminHeaders,
    });
    const item = response.json().data.items[0];

    expect(response.statusCode).toBe(200);
    expect(item).toMatchObject({
      ruleCode: "EVENING_SUSTAINED_HIGH",
      state: "open",
      reviewEventId: EVENING_EVENT_ID,
      reviewStatus: "closed",
      reviewStatusLabel: "已关闭",
    });
  });

  it("事件状态过滤在流转后反映最新状态", async () => {
    const closed = await app.inject({
      method: "GET",
      url: "/api/v1/events?status=closed",
      headers: adminHeaders,
    });
    const pending = await app.inject({
      method: "GET",
      url: "/api/v1/events?status=pending-review",
      headers: adminHeaders,
    });

    expect(
      closed.json().data.items.map((item: { id: string }) => item.id),
    ).toEqual([EVENING_EVENT_ID]);
    expect(pending.json().data.count).toBe(3);
  });
});
