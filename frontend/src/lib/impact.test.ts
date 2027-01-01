import { describe, expect, it } from "vitest";
import type { AIIntent, LiveSnapshot, MicroImpact } from "../types/api";
import { auditHistory, dollarRange, formatRange, multiplierFor, usdTotalInCad } from "./impact";

const none: MicroImpact = {
  monthlyCadLow: null,
  monthlyCadHigh: null,
  oneTimeCadLow: null,
  oneTimeCadHigh: null,
  horizon: "",
  assumptions: [],
  formulaId: "",
  formulaVersion: "",
};

const intent = (category: string, auditLog: AIIntent["auditLog"] = []) =>
  ({ signal: { category, title: category }, auditLog }) as unknown as AIIntent;

describe("dollarRange", () => {
  it("keeps monthly and one-time costs apart", () => {
    const monthly = dollarRange({ ...none, monthlyCadLow: 38, monthlyCadHigh: 74 })!;
    const once = dollarRange({ ...none, oneTimeCadLow: 120, oneTimeCadHigh: 270 })!;
    expect(formatRange(monthly)).toBe("$38–$74 a month");
    expect(formatRange(once)).toBe("$120–$270 one time");
  });

  it("scales both ends", () => {
    const range = dollarRange({ ...none, monthlyCadLow: 10, monthlyCadHigh: 20 }, 1.5);
    expect(range).toMatchObject({ low: 15, high: 30 });
  });

  it("tells a zero estimate from no estimate", () => {
    expect(dollarRange(none)).toBeNull();
    expect(dollarRange({ ...none, monthlyCadLow: 0, monthlyCadHigh: 0 })).toMatchObject({ high: 0 });
  });
});

it("ignores an adjustment that belongs to another alert", () => {
  const live = {
    activeImpact: { category: "FUEL_COMMUTE", multiplier: 1.4 },
  } as unknown as LiveSnapshot;
  expect(multiplierFor(intent("FUEL_COMMUTE"), live)).toBe(1.4);
  expect(multiplierFor(intent("FOOD_GROCERIES"), live)).toBe(1);
  expect(multiplierFor(intent("FUEL_COMMUTE"), null)).toBe(1);
});

it("converts only the USD subscriptions", () => {
  expect(usdTotalInCad([{ ccy: "USD", mo: 10 }, { ccy: "CAD", mo: 99 }], 1.4)).toBeCloseTo(14);
});

it("lists the newest events first", () => {
  const rows = auditHistory(
    [
      intent("A", [
        { ts: "2026-01-01T00:00:00Z", event: "PENDING" },
        { ts: "2026-01-03T00:00:00Z", event: "APPROVED" },
      ]),
      intent("B", [{ ts: "2026-01-02T00:00:00Z", event: "PENDING" }]),
    ],
    2,
  );
  expect(rows.map((r) => `${r.title} ${r.event}`)).toEqual(["A APPROVED", "B PENDING"]);
});
