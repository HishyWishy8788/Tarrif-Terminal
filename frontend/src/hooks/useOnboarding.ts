import { useSyncExternalStore } from "react";

export type SpendingBand = "<2k" | "2-4k" | "4-6k" | "6k+";
export type BufferBand = "<1mo" | "1-3mo" | "3-6mo" | "6mo+";
export type StressTag = "groceries" | "fuel" | "rent-utilities" | "job-risk";

export interface OnboardingAnswers {
  spending?: SpendingBand;
  buffer?: BufferBand;
  stress: StressTag[];
  completed: boolean;
}

const STORAGE_KEY = "tariff.onboarding.v1";

function load(): OnboardingAnswers {
  if (typeof window === "undefined") return { stress: [], completed: false };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { stress: [], completed: false };
    const parsed = JSON.parse(raw);
    return {
      spending: parsed.spending,
      buffer: parsed.buffer,
      stress: Array.isArray(parsed.stress) ? parsed.stress : [],
      completed: !!parsed.completed,
    };
  } catch {
    return { stress: [], completed: false };
  }
}

function save(answers: OnboardingAnswers) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(answers));
  } catch {
    /* no-op */
  }
}

// One copy for the whole app, so that answering the questions updates the
// dashboard straight away.
let current = load();
const listeners = new Set<() => void>();

function set(next: OnboardingAnswers) {
  current = next;
  listeners.forEach((notify) => notify());
}

function subscribe(notify: () => void) {
  listeners.add(notify);
  return () => {
    listeners.delete(notify);
  };
}

function update(patch: Partial<OnboardingAnswers>) {
  const next = { ...current, ...patch };
  save(next);
  set(next);
}

function reset() {
  update({ spending: undefined, buffer: undefined, stress: [], completed: false });
}

if (typeof window !== "undefined") {
  // Another tab changed the answers.
  window.addEventListener("storage", (e) => {
    if (e.key === STORAGE_KEY) set(load());
  });
  // ?onboarding=1 asks the questions again.
  if (new URLSearchParams(window.location.search).get("onboarding") === "1") reset();
}

export function useOnboarding() {
  const answers = useSyncExternalStore(subscribe, () => current);
  return { ...answers, update, reset };
}
