import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "../api/client";
import { LiveDigit } from "../components/LiveDigit";
import { ProgressBar } from "../components/ProgressBar";
import { SectionHeader } from "../components/SectionHeader";
import { CATEGORY_LABELS, CATEGORY_TONES, relativeTime } from "../components/labels";
import { useLiveData } from "../hooks/useLiveData";
import { useActiveIntent, useDecide, type IntentAction } from "../hooks/useIntents";
import { SCENARIOS, type ScenarioKey } from "../data/mocks";
import { type DollarRange, dollarRange, formatRange, multiplierFor } from "../lib/impact";
import type { AIIntent, EventCategory, WaveSample, WorldSignal } from "../types/api";

interface Props {
  scenario: ScenarioKey;
}

const HouseholdIcon = (
  <svg viewBox="0 0 24 24">
    <path d="M3 11l9-7 9 7v9a2 2 0 0 1-2 2h-4v-7H9v7H5a2 2 0 0 1-2-2z" />
  </svg>
);

function buildWavePath(samples: WaveSample[], width = 400, height = 200): string {
  if (samples.length === 0) {
    return "M0,140 C60,90 110,180 180,120 C240,70 300,150 400,100";
  }
  const xs = samples.map((_, i) => (i / Math.max(1, samples.length - 1)) * width);
  const values = samples.map((s) => s.value);
  const max = Math.max(1, ...values);
  // Map value high→low to y low→high (inverted, with 30% headroom on top)
  const ys = values.map((v) => height - (v / max) * (height * 0.7) - 16);
  // Smoothed Catmull-Rom-ish path via simple bezier control points
  const segments: string[] = [];
  for (let i = 1; i < xs.length; i++) {
    const prev = i === 0 ? 0 : i - 1;
    const cx1 = (xs[prev] + xs[i]) / 2;
    const cy1 = ys[prev];
    const cx2 = cx1;
    const cy2 = ys[i];
    segments.push(`C${cx1.toFixed(1)},${cy1.toFixed(1)} ${cx2.toFixed(1)},${cy2.toFixed(1)} ${xs[i].toFixed(1)},${ys[i].toFixed(1)}`);
  }
  return `M${xs[0].toFixed(1)},${ys[0].toFixed(1)} ${segments.join(" ")}`;
}

function ImpactAmount({ range }: { range: DollarRange | null }) {
  if (!range) return <p className="impact-none">No dollar estimate</p>;
  const saving = range.high < 0;
  const low = Math.abs(range.low);
  const high = Math.abs(range.high);
  return (
    <div className="impact-value">
      <span aria-hidden>{saving ? "−" : "+"}$</span>
      {low !== high && (
        <>
          <LiveDigit value={low} ariaLabel="Lowest estimate in CAD" />
          <span aria-hidden>–</span>
        </>
      )}
      <LiveDigit value={high} ariaLabel="Highest estimate in CAD" />
      <span className="impact-value-suffix">
        {range.cadence === "monthly" ? "/mo" : "one time"}
      </span>
    </div>
  );
}

function HowCalculated({ intent, multiplier }: { intent: AIIntent; multiplier: number }) {
  const base = dollarRange(intent.impact);
  return (
    <details className="impact-details">
      <summary>How this was calculated</summary>
      <ul>
        {intent.impact.assumptions.map((a) => (
          <li key={a}>{a}</li>
        ))}
        {base && multiplier !== 1 && (
          <li>
            Starts from {formatRange(base)}, then ×{multiplier.toFixed(2)} for current news
            volume and your calibration answers.
          </li>
        )}
      </ul>
    </details>
  );
}

function FeedCardFromSignal({ signal }: { signal: WorldSignal }) {
  return (
    <article className="card feed-card col-4 hoverable">
      <div className="feed-card-head">
        <span className="feed-card-source">{signal.source}</span>
        <span>{relativeTime(signal.ts)}</span>
      </div>
      <span className={`tone-chip tone-${CATEGORY_TONES[signal.category]}`}>
        {CATEGORY_LABELS[signal.category]}
      </span>
      <h3 className="feed-card-title">{signal.title}</h3>
      <div className="feed-card-foot">
        <span className="feed-card-impact">
          {signal.snippet || signal.rationale}
        </span>
        <span className="feed-card-value up">
          {Math.round(signal.confidence * 100)}%
        </span>
      </div>
    </article>
  );
}

export function DashboardScreen({ scenario }: Props) {
  const activeQ = useActiveIntent();
  const globalQ = useQuery({
    queryKey: ["feed", "GLOBAL"],
    queryFn: () => api.feed("GLOBAL"),
    refetchInterval: 30_000,
  });
  const marketQ = useQuery({
    queryKey: ["feed", "MARKET"],
    queryFn: () => api.feed("MARKET"),
    refetchInterval: 30_000,
  });
  const liveQ = useLiveData();

  const decideM = useDecide();

  const example = SCENARIOS.find((s) => s.key === scenario)?.example;
  const intent = activeQ.data ?? null;
  const live = liveQ.data ?? null;

  // An example has no alert behind it. Its buttons must not act on whichever
  // alert happens to be open.
  const shown = example ? null : intent;
  const multiplier = shown ? multiplierFor(shown, live) : 1;
  const range: DollarRange | null = example
    ? { low: example.monthlyCad, high: example.monthlyCad, cadence: "monthly" }
    : shown && dollarRange(shown.impact, multiplier);

  const onAction = (action: IntentAction) => {
    if (shown) decideM.mutate({ id: shown.id, action });
  };

  const wavePath = useMemo(
    () => buildWavePath(live?.waveSamples ?? []),
    [live?.waveSamples],
  );
  const pressures = Object.entries(live?.pressureByCategory ?? {})
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3) as [EventCategory, number][];

  const idle = activeQ.isLoading
    ? "Checking for alerts…"
    : activeQ.isError
      ? "Could not reach the Tariff server. Check that the backend is running."
      : "No alerts need a decision. Pick a demo scenario in the sidebar to try one.";

  // Top 3 feed cards from real signals (mix global + market by recency).
  const feed = [...(globalQ.data ?? []), ...(marketQ.data ?? [])]
    .sort((a, b) => (a.ts > b.ts ? -1 : 1))
    .slice(0, 3);

  return (
    <div>
      <SectionHeader
        icon={HouseholdIcon}
        title="Household Impact"
        subtitle={
          live
            ? live.headlineCount > 0
              ? `${live.headlineCount} live headlines tracked`
              : "Showing sample headlines. No live news is connected."
            : "Macro signals translated into household budget impacts"
        }
        pill={example ? "Example" : intent ? "Needs your decision" : activeQ.isSuccess ? "All clear" : "Waiting"}
      />

      <div className="grid12">
        {/* Household Impact card */}
        <article className="card impact-card col-5">
          <div className="impact-head">
            <div>
              <p className="impact-eyebrow">Household Impact</p>
              <p className="impact-sub">{example ? "Example only, not your household" : "Estimated cost to your household"}</p>
            </div>
            <span className="impact-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24">
                <path d="M3 17l6-6 4 4 8-8M14 7h7v7" />
              </svg>
            </span>
          </div>

          {example || shown ? <ImpactAmount range={range} /> : null}

          <p className="impact-supporting">
            {example?.body ?? shown?.narrative.causalChain ?? idle}
          </p>

          {shown && <HowCalculated intent={shown} multiplier={multiplier} />}

          {shown && (
            <div className="impact-foot">
              {CATEGORY_LABELS[shown.signal.category]} · {shown.impact.horizon}
            </div>
          )}
        </article>

        {/* Exposure Vectors with wave */}
        <article className="card exposure-card col-7">
          <div className="exposure-head">
            <div>
              <p className="exposure-eyebrow">News pressure</p>
              <p className="exposure-title">Last 30 minutes</p>
              <p className="exposure-sub">Matching headlines. Older ones count for less.</p>
            </div>
            <span className="section-header-pill pill-live">Live</span>
          </div>

          <div className="exposure-wave" aria-hidden="true">
            <svg viewBox="0 0 400 200" preserveAspectRatio="none" className="wave-breath">
              <defs>
                <linearGradient id="wave" x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0%" stopColor="#10b981" stopOpacity="0.35" />
                  <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
                </linearGradient>
              </defs>
              <path d={`${wavePath} L400,200 L0,200 Z`} fill="url(#wave)" />
              <path d={wavePath} stroke="#34d399" strokeWidth="2" opacity="0.85" fill="none" />
            </svg>
          </div>

          <div className="exposure-grid">
            {pressures.map(([category, score]) => (
              <div key={category} className={`exposure-cell tone-${CATEGORY_TONES[category]}`}>
                <small>{CATEGORY_LABELS[category]}</small>
                <strong>{score.toFixed(1)}</strong>
              </div>
            ))}
          </div>
        </article>

        {/* AI Guardrail */}
        <article className="card guardrail-card col-12">
          <header className="guardrail-head">
            <div className="guardrail-head-left">
              <span className="guardrail-head-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24">
                  <path d="M12 1 3 5v7c0 5 4 9 9 11 5-2 9-6 9-11V5z" />
                </svg>
              </span>
              <h2>AI Guardrail · Recommendation</h2>
            </div>
            <span className="guardrail-status">
              {shown ? "Waiting for you" : "Nothing to decide"}
            </span>
          </header>

          <div className="guardrail-body">
            <div className="guardrail-recommendation">
              <h3>{example?.title ?? shown?.signal.title ?? "Nothing to decide"}</h3>
              <p>
                {example
                  ? "This is an illustration, so there is nothing to approve."
                  : shown
                    ? `Suggested step: ${shown.narrative.recommendedAction}.`
                    : idle}
              </p>
              <div className="guardrail-actions">
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={!shown || decideM.isPending}
                  onClick={() => onAction("approve")}
                >
                  Approve Action
                </button>
                <button
                  type="button"
                  className="btn btn-ghost"
                  disabled={!shown || decideM.isPending}
                  onClick={() => onAction("snooze")}
                >
                  Later (1 hour)
                </button>
                <button
                  type="button"
                  className="btn btn-quiet"
                  disabled={!shown || decideM.isPending}
                  onClick={() => onAction("reject")}
                >
                  Dismiss
                </button>
              </div>
              {decideM.isError && (
                <p className="form-error" role="alert">
                  That decision was not saved. The alert has been refreshed.
                </p>
              )}
              <p className="guardrail-note">
                Approving records your decision. Tariff never moves money.
              </p>
            </div>

            {shown && (
              <div className="guardrail-confidence">
                <div className="guardrail-confidence-eyebrow">Why you are seeing this</div>
                <ProgressBar
                  label="Match confidence"
                  value={Math.round(shown.signal.confidence * 100)}
                  tone="mint"
                />
                <p>{shown.signal.rationale}</p>
                <p>Source: {shown.signal.source}</p>
              </div>
            )}
          </div>
        </article>

        {/* 3 mini feed cards from real signals */}
        {feed.length === 0 ? (
          <p className="card-subtle col-12" style={{ color: "var(--text-mute)" }}>
            {globalQ.isLoading || marketQ.isLoading ? "Loading signals…" : "No signals yet."}
          </p>
        ) : (
          feed.map((s) => <FeedCardFromSignal key={s.id} signal={s} />)
        )}
      </div>
    </div>
  );
}
