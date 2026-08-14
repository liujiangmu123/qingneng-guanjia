import { describe, expect, it } from "vitest";
import type { DormReading, RuleCode, ScenarioId } from "../src/model.js";
import { evaluateReading, evaluateReadings } from "../src/rule-engine.js";
import {
  expectedRulesForScenario,
  getDormReadings,
  listScenarios,
} from "../src/simulation.js";

function reading(overrides: Partial<DormReading>): DormReading {
  return {
    dormId: "dorm-test",
    dormName: "测试宿舍楼",
    dormType: "六人间",
    measuredAt: "2026-06-15T20:00:00+08:00",
    currentKw: 80,
    baselineKw: 80,
    capacityKw: 200,
    sustainedMinutes: 10,
    weekKwh: 5000,
    baselineWeekKwh: 5000,
    ...overrides,
  };
}

function codesOf(input: DormReading): RuleCode[] {
  return evaluateReading(input).map((item) => item.ruleCode);
}

describe("宿舍用能确定性规则引擎", () => {
  it("晚间持续高负荷：在阈值边界（130%、45分钟、18点）触发", () => {
    expect(
      codesOf(
        reading({
          measuredAt: "2026-06-15T18:00:00+08:00",
          currentKw: 104,
          baselineKw: 80,
          sustainedMinutes: 45,
        }),
      ),
    ).toContain("EVENING_SUSTAINED_HIGH");
  });

  const eveningNoTriggerCases: Array<{
    name: string;
    input: Partial<DormReading>;
  }> = [
    {
      name: "晚间窗口之前（17点）不触发",
      input: {
        measuredAt: "2026-06-15T17:59:00+08:00",
        currentKw: 160,
        baselineKw: 80,
        sustainedMinutes: 90,
      },
    },
    {
      name: "白天中午即使高负荷也不触发晚间规则",
      input: {
        measuredAt: "2026-06-15T12:00:00+08:00",
        currentKw: 160,
        baselineKw: 80,
        sustainedMinutes: 120,
      },
    },
    {
      name: "持续时间不足 45 分钟不触发",
      input: {
        measuredAt: "2026-06-15T21:00:00+08:00",
        currentKw: 160,
        baselineKw: 80,
        sustainedMinutes: 44,
      },
    },
    {
      name: "低于 130% 阈值不触发",
      input: {
        measuredAt: "2026-06-15T21:00:00+08:00",
        currentKw: 103,
        baselineKw: 80,
        sustainedMinutes: 90,
      },
    },
  ];

  it.each(eveningNoTriggerCases)("晚间规则：$name", ({ input }) => {
    expect(codesOf(reading(input))).not.toContain("EVENING_SUSTAINED_HIGH");
  });

  it("深夜异常持续负荷：在阈值边界（150%、60分钟、深夜窗口）触发", () => {
    for (const measuredAt of [
      "2026-06-16T00:05:00+08:00",
      "2026-06-16T05:59:00+08:00",
    ]) {
      expect(
        codesOf(
          reading({
            measuredAt,
            currentKw: 75,
            baselineKw: 50,
            sustainedMinutes: 60,
          }),
        ),
      ).toContain("LATE_NIGHT_PERSISTENT");
    }
  });

  it("深夜规则：6 点以后或持续不足 60 分钟不触发", () => {
    expect(
      codesOf(
        reading({
          measuredAt: "2026-06-16T06:10:00+08:00",
          currentKw: 75,
          baselineKw: 50,
          sustainedMinutes: 90,
        }),
      ),
    ).not.toContain("LATE_NIGHT_PERSISTENT");
    expect(
      codesOf(
        reading({
          measuredAt: "2026-06-16T01:00:00+08:00",
          currentKw: 75,
          baselineKw: 50,
          sustainedMinutes: 59,
        }),
      ),
    ).not.toContain("LATE_NIGHT_PERSISTENT");
  });

  it("节能改善记录：本周用电恰为周基线 92% 时触发，92% 以上不触发", () => {
    expect(
      codesOf(reading({ weekKwh: 4600, baselineWeekKwh: 5000 })),
    ).toContain("IMPROVEMENT_RECORDED");
    expect(
      codesOf(reading({ weekKwh: 4601, baselineWeekKwh: 5000 })),
    ).not.toContain("IMPROVEMENT_RECORDED");
  });

  it("规则输出可解释：包含基线值、当前值、持续分钟数与边界声明", () => {
    const matches = evaluateReading(
      reading({
        measuredAt: "2026-06-16T01:00:00+08:00",
        currentKw: 78,
        baselineKw: 42,
        sustainedMinutes: 85,
      }),
    );

    expect(matches).toHaveLength(1);
    const match = matches[0];
    expect(match).toMatchObject({
      ruleCode: "LATE_NIGHT_PERSISTENT",
      kind: "anomaly",
      severity: "medium",
      currentValue: 78,
      baselineValue: 42,
      unit: "kW",
      sustainedMinutes: 85,
      deviationPercent: 85.7,
    });
    expect(match?.explanation).toContain("78 kW");
    expect(match?.explanation).toContain("42 kW");
    expect(match?.explanation).toContain("85 分钟");
    expect(match?.reviewNote).toContain("人工复核");
    expect(match?.reviewNote).toContain("不推断具体电器");
    expect(match?.reviewNote).toContain("不判断人员是否在寝");
    expect(match?.reviewNote).toContain("不替代漏电保护器");
  });

  it("改善记录以自身基线为参照并使用 kWh 口径", () => {
    const matches = evaluateReading(
      reading({ weekKwh: 8000, baselineWeekKwh: 9200 }),
    );

    expect(matches).toHaveLength(1);
    expect(matches[0]).toMatchObject({
      ruleCode: "IMPROVEMENT_RECORDED",
      kind: "improvement",
      severity: "positive",
      currentValue: 8000,
      baselineValue: 9200,
      unit: "kWh",
      deviationPercent: -13,
    });
    expect(matches[0]?.explanation).toContain("低碳积分");
    expect(matches[0]?.reviewNote).toContain("自身历史基线");
  });

  it("同一场景重复评估结果完全一致（确定性）", () => {
    const readings = getDormReadings("late-night");
    expect(evaluateReadings(readings)).toEqual(evaluateReadings(readings));
  });

  const scenarioExpectations: Record<
    ScenarioId,
    { rules: RuleCode[]; matchCount: number; dormIds: string[] }
  > = {
    normal: { rules: [], matchCount: 0, dormIds: [] },
    "evening-high": {
      rules: ["EVENING_SUSTAINED_HIGH"],
      matchCount: 1,
      dormIds: ["dorm-1"],
    },
    "late-night": {
      rules: ["LATE_NIGHT_PERSISTENT"],
      matchCount: 1,
      dormIds: ["dorm-1"],
    },
    improving: {
      rules: ["IMPROVEMENT_RECORDED"],
      matchCount: 1,
      dormIds: ["dorm-1"],
    },
    challenge: {
      rules: ["IMPROVEMENT_RECORDED"],
      matchCount: 3,
      dormIds: ["dorm-1", "dorm-3", "dorm-4"],
    },
  };

  it("5 个标准场景各自命中预期规则", () => {
    const scenarios = listScenarios();
    expect(scenarios).toHaveLength(5);
    expect(scenarios.map((item) => item.id)).toEqual([
      "normal",
      "evening-high",
      "late-night",
      "improving",
      "challenge",
    ]);

    for (const scenario of scenarios) {
      const expected = scenarioExpectations[scenario.id];
      const matches = evaluateReadings(getDormReadings(scenario.id));

      expect(scenario.expectedRules).toEqual(expected.rules);
      expect(expectedRulesForScenario(scenario.id)).toEqual(expected.rules);
      expect(matches).toHaveLength(expected.matchCount);
      expect([...new Set(matches.map((item) => item.ruleCode))]).toEqual(
        expected.rules,
      );
      expect(matches.map((item) => item.dormId).sort()).toEqual(
        expected.dormIds,
      );
    }
  });

  it("宿舍楼注册数据符合功率量级：基线 60—120 kW，容量 150—220 kW", () => {
    for (const scenarioId of ["normal", "evening-high", "improving", "challenge"] as const) {
      for (const item of getDormReadings(scenarioId)) {
        expect(item.baselineKw).toBeGreaterThanOrEqual(60);
        expect(item.baselineKw).toBeLessThanOrEqual(120);
        expect(item.capacityKw).toBeGreaterThanOrEqual(150);
        expect(item.capacityKw).toBeLessThanOrEqual(220);
        expect(item.dormName).toMatch(/^[一二三四五]号宿舍楼$/);
      }
    }
  });
});
