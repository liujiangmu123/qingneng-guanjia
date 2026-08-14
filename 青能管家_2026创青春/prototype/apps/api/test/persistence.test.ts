import { existsSync } from "node:fs";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { buildApp } from "../src/app.js";

const studentHeaders = {
  "x-demo-role": "student",
  "x-demo-user-id": "student-demo-001",
};

const adminHeaders = {
  "x-demo-role": "admin",
  "x-demo-user-id": "admin-demo-001",
};

const EVENING_EVENT_ID = "evt-evening-high-dorm-1-evening_sustained_high";

describe("运行时状态持久化", () => {
  it("运行时变更写入文件并在重启后恢复", async () => {
    const dir = await mkdtemp(join(tmpdir(), "qngj-state-"));
    const file = join(dir, "runtime-state.json");

    try {
      const first = await buildApp({ runtimeStateFile: file });
      await first.ready();

      const review = await first.inject({
        method: "POST",
        url: `/api/v1/events/${EVENING_EVENT_ID}/review`,
        headers: adminHeaders,
        payload: {
          targetStatus: "confirmed-explainable",
          note: "持久化演示：确认可解释。",
        },
      });
      expect(review.statusCode).toBe(200);

      const completion = await first.inject({
        method: "POST",
        url: "/api/v1/tasks/task-004/complete",
        headers: studentHeaders,
      });
      expect(completion.statusCode).toBe(200);
      await first.close();

      expect(existsSync(file)).toBe(true);
      const persisted = JSON.parse(await readFile(file, "utf8"));
      expect(persisted.version).toBe(1);
      expect(persisted.events).toHaveLength(1);
      expect(persisted.taskCompletions).toHaveLength(1);

      const second = await buildApp({ runtimeStateFile: file });
      await second.ready();

      const events = await second.inject({
        method: "GET",
        url: "/api/v1/events?status=confirmed-explainable",
        headers: adminHeaders,
      });
      expect(events.json().data.count).toBe(1);
      expect(events.json().data.items[0].id).toBe(EVENING_EVENT_ID);
      expect(events.json().data.items[0].reviewHistory).toHaveLength(1);

      const ledger = await second.inject({
        method: "GET",
        url: "/api/v1/students/student-demo-001/points-ledger",
        headers: studentHeaders,
      });
      expect(ledger.json().data.currentBalance).toBe(1360);

      const audit = await second.inject({
        method: "GET",
        url: "/api/v1/audit-log",
        headers: adminHeaders,
      });
      expect(audit.json().data.totalCount).toBeGreaterThanOrEqual(2);
      await second.close();
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });

  it("损坏的状态文件被忽略，保持确定性初始状态", async () => {
    const dir = await mkdtemp(join(tmpdir(), "qngj-broken-"));
    const file = join(dir, "runtime-state.json");

    try {
      await writeFile(file, "not-json{{{", "utf8");
      const app = await buildApp({ runtimeStateFile: file });
      await app.ready();

      const events = await app.inject({
        method: "GET",
        url: "/api/v1/events",
        headers: adminHeaders,
      });
      const body = events.json();

      expect(events.statusCode).toBe(200);
      expect(body.data.count).toBe(6);
      expect(body.data.statusCounts["pending-review"]).toBe(6);
      await app.close();
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });

  it("未配置持久化时为内存模式：新实例恢复确定性初始状态", async () => {
    const first = await buildApp();
    await first.ready();
    const completion = await first.inject({
      method: "POST",
      url: "/api/v1/tasks/task-004/complete",
      headers: studentHeaders,
    });
    expect(completion.statusCode).toBe(200);
    await first.close();

    const second = await buildApp();
    await second.ready();
    const ledger = await second.inject({
      method: "GET",
      url: "/api/v1/students/student-demo-001/points-ledger",
      headers: studentHeaders,
    });
    expect(ledger.json().data.currentBalance).toBe(1320);
    await second.close();
  });
});
