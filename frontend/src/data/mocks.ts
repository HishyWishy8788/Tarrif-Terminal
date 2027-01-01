// Sample content for the parts of the app that have no backend yet, plus the demo
// scenarios. Screens that show sample content say so.

import type { SeedKey } from "../types/api";

export type Tone = "mint" | "amber" | "rose" | "sky" | "muted";

// ---------- Scenarios ----------

export type ScenarioKey =
  | "none"
  | "grocery-spike"
  | "fuel-jump"
  | "repair-costs"
  | "job-risk"
  | "boc-cut"
  | "cad-weakens";

export interface Scenario {
  key: ScenarioKey;
  label: string;
  tone: Tone;
  /** Creates a real alert, calculated by the backend from the profile. */
  backendSeed?: SeedKey;
  /** A fixed illustration with no alert behind it, so nothing to approve. */
  example?: { title: string; body: string; monthlyCad: number };
}

export const SCENARIOS: Scenario[] = [
  { key: "grocery-spike", label: "Grocery price spike", tone: "mint", backendSeed: "food" },
  { key: "fuel-jump", label: "Fuel price jump", tone: "amber", backendSeed: "fuel" },
  { key: "repair-costs", label: "Repair parts tariff", tone: "sky", backendSeed: "repairs" },
  { key: "job-risk", label: "Layoffs in your sector", tone: "rose", backendSeed: "labor" },
  {
    key: "boc-cut",
    label: "BoC rate cut (example)",
    tone: "muted",
    example: {
      title: "BoC rate cut",
      body: "A 25 basis point cut would save about $48 a month on a typical variable mortgage.",
      monthlyCad: -48,
    },
  },
  {
    key: "cad-weakens",
    label: "CAD weakens 5% (example)",
    tone: "muted",
    example: {
      title: "CAD weakens 5%",
      body: "Subscriptions and goods priced in US dollars would cost about $31 more a month.",
      monthlyCad: 31,
    },
  },
];

// ---------- Economic News view ----------

export const ECON_CALENDAR = [
  { when: "Tue 09:30", what: "CA CPI release", weight: "high" },
  { when: "Wed 14:00", what: "FOMC minutes", weight: "high" },
  { when: "Thu 08:30", what: "US jobless claims", weight: "med" },
  { when: "Fri 10:00", what: "BoC Macklem speech", weight: "med" },
];

// ---------- Market News view ----------

export interface MarketTicker {
  sym: string;
  name: string;
  px: string;
  chg: string;
  dir: "up" | "down";
}

export const MARKET_TAPE: MarketTicker[] = [
  { sym: "WTI", name: "Crude Oil", px: "$84.32", chg: "+6.4%", dir: "up" },
  { sym: "USDCAD", name: "FX (USD)", px: "1.41", chg: "+0.8%", dir: "up" },
  { sym: "TSX", name: "Composite", px: "21,884", chg: "−0.3%", dir: "down" },
  { sym: "Wheat", name: "CBOT", px: "$6.42", chg: "+2.2%", dir: "up" },
  { sym: "Gold", name: "Spot", px: "$2,378", chg: "+0.4%", dir: "up" },
];

// ---------- Household view ----------

export const ACCOUNTS = [
  { name: "RBC Chequing", kind: "Cash", value: "$4,820" },
  { name: "Tangerine Savings", kind: "Cash", value: "$11,340" },
  { name: "Amex Cobalt", kind: "Credit", value: "−$612" },
  { name: "Wealthsimple TFSA", kind: "Invest", value: "$38,902" },
];

export const ENVELOPES = [
  { cat: "Groceries", spent: 462, cap: 600 },
  { cat: "Transport", spent: 318, cap: 350 },
  { cat: "Utilities", spent: 184, cap: 240 },
  { cat: "Streaming & subs", spent: 71, cap: 80 },
  { cat: "Dining", spent: 245, cap: 300 },
];

export const SUBS = [
  { name: "Netflix", ccy: "USD", mo: 22.99 },
  { name: "Adobe CC", ccy: "USD", mo: 26.99 },
  { name: "Spotify", ccy: "CAD", mo: 12.99 },
  { name: "iCloud", ccy: "USD", mo: 3.99 },
  { name: "NYTimes", ccy: "USD", mo: 17.0 },
];

export const HEATING = [
  { kind: "Oil furnace", note: "Primary · 1985L tank" },
  { kind: "Heat pump", note: "Shoulder seasons" },
];

// ---------- Profile view ----------

export const RISK_POSTURE = [
  { label: "Tariff & trade sensitivity", value: 78, tone: "rose" as Tone },
  { label: "Rate sensitivity (mortgage)", value: 64, tone: "amber" as Tone },
  { label: "FX exposure (USD subs)", value: 52, tone: "sky" as Tone },
  { label: "Energy / heating", value: 71, tone: "amber" as Tone },
];

export const TOGGLES = [
  { label: "Allow grocery substitutions", on: true, locked: false },
  { label: "Auto-flag USD subscriptions", on: true, locked: false },
  { label: "Heating-oil watch", on: true, locked: false },
  { label: "Auto-execute any action", on: false, locked: true },
];

export const ADVISORY_NOTE =
  "Tariff is advisory-only. Every action requires your manual confirmation. No brokerage, no order routing, no autonomous spending.";

// ---------- Right rail: insights, audit, chat suggestions ----------

export const ANALYSTS = [
  {
    name: "Eira Lindgren",
    role: "Macro Analyst",
    note:
      "Tariff pass-through to Canadian retail typically lands in week 3. Expect a brief dip in basket inflation before the full step-up.",
    avatarTone: "mint" as Tone,
  },
  {
    name: "Marcus Vane",
    role: "Household Strategy",
    note:
      "Approving the substitute plan will offset roughly 80% of the new produce cost without changing your shopping cadence.",
    avatarTone: "sky" as Tone,
  },
  {
    name: "Priya Rao",
    role: "FX & Subscriptions",
    note:
      "USD subs are the quiet leak right now. A small annual prepay on Adobe locks today's CAD rate.",
    avatarTone: "amber" as Tone,
  },
];

export type ViewKey = "dashboard" | "economic" | "market" | "household" | "profile";

export const CHAT_SUGGESTIONS: Record<ViewKey, string[]> = {
  dashboard: [
    "Summarize this week's alerts",
    "Explain the current Guardrail",
    "What's the net household impact?",
  ],
  economic: [
    "Which macro events hit my budget?",
    "What does a BoC cut mean for me?",
    "Why is the tariff signal hawkish?",
  ],
  market: [
    "How do today's tickers affect me?",
    "Why did WTI move my fuel cost?",
    "USD/CAD impact on my subs?",
  ],
  household: [
    "Which envelope is closest to its cap?",
    "Total USD subscription exposure?",
    "Should I pre-buy heating oil?",
  ],
  profile: [
    "Explain my risk posture",
    "What permissions am I granting?",
    "Why is auto-execute disabled?",
  ],
};

export const VIEW_TITLES: Record<ViewKey, string> = {
  dashboard: "Dashboard",
  economic: "Economic News",
  market: "Market News",
  household: "Household",
  profile: "Profile",
};
