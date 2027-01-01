import type { AIIntent, AuditEntry, LiveSnapshot, MicroImpact } from "../types/api";

export interface DollarRange {
  low: number;
  high: number;
  cadence: "monthly" | "one-time";
}

/** The dollar range of an estimate, or null when the formula gives no figure. */
export function dollarRange(impact: MicroImpact, multiplier = 1): DollarRange | null {
  const scale = (n: number) => Math.round(n * multiplier);
  if (impact.monthlyCadHigh != null) {
    return {
      low: scale(impact.monthlyCadLow ?? impact.monthlyCadHigh),
      high: scale(impact.monthlyCadHigh),
      cadence: "monthly",
    };
  }
  if (impact.oneTimeCadHigh != null) {
    return {
      low: scale(impact.oneTimeCadLow ?? impact.oneTimeCadHigh),
      high: scale(impact.oneTimeCadHigh),
      cadence: "one-time",
    };
  }
  return null;
}

/** The adjustment applies to one alert, so ignore it once another is on screen. */
export function multiplierFor(intent: AIIntent, live: LiveSnapshot | null): number {
  return live?.activeImpact.category === intent.signal.category
    ? live.activeImpact.multiplier
    : 1;
}

export function formatRange({ low, high, cadence }: DollarRange): string {
  const amount = low === high ? `$${high}` : `$${low}–$${high}`;
  return cadence === "monthly" ? `${amount} a month` : `${amount} one time`;
}

/** Total of the USD prices in `items`, converted to CAD. CAD prices are left out. */
export function usdTotalInCad(items: { ccy: string; mo: number }[], usdCad: number): number {
  return items.filter((i) => i.ccy === "USD").reduce((sum, i) => sum + i.mo, 0) * usdCad;
}

export interface HistoryRow extends AuditEntry {
  title: string;
}

/** Every logged event across all alerts, newest first. */
export function auditHistory(intents: AIIntent[], limit: number): HistoryRow[] {
  return intents
    .flatMap((i) => i.auditLog.map((entry) => ({ ...entry, title: i.signal.title })))
    .sort((a, b) => Date.parse(b.ts) - Date.parse(a.ts))
    .slice(0, limit);
}
