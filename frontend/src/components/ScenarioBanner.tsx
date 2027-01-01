import { SCENARIOS, type ScenarioKey } from "../data/mocks";
import { useActiveIntent } from "../hooks/useIntents";

interface Props {
  scenario: ScenarioKey;
  onOpenProfile: () => void;
}

export function ScenarioBanner({ scenario, onOpenProfile }: Props) {
  const intentQ = useActiveIntent();
  const example = SCENARIOS.find((s) => s.key === scenario)?.example;
  const intent = intentQ.data;

  let tone = "mint";
  let label = "All clear:";
  let text = "No alerts need a decision";
  if (example) {
    tone = "muted";
    label = "Example:";
    text = example.title;
  } else if (intentQ.isError) {
    tone = "rose";
    label = "Offline:";
    text = "Could not reach the Tariff server";
  } else if (intentQ.isLoading) {
    tone = "muted";
    label = "Loading:";
    text = "Checking for alerts";
  } else if (intent) {
    tone = "amber";
    label = intent.signal.origin === "DEMO" ? "Demo alert:" : "Alert:";
    text = intent.signal.title;
  }

  return (
    <div className={`scenario-banner tone-${tone}`} role="status" aria-live="polite">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3" />
        <path d="M12 9v4M12 17h.01" />
      </svg>
      <strong style={{ fontWeight: 700 }}>{label}</strong>
      <span style={{ flex: 1, minWidth: 0, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
        {text}
      </span>
      <div className="scenario-banner-actions">
        <button type="button" aria-label="Household profile" title="Household profile" onClick={onOpenProfile}>
          <svg viewBox="0 0 24 24" width="14" height="14" stroke="currentColor" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="3" />
            <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
          </svg>
        </button>
      </div>
    </div>
  );
}
