import { ANALYSTS, type Tone, type ViewKey } from "../data/mocks";
import { useAllIntents } from "../hooks/useIntents";
import { auditHistory } from "../lib/impact";
import { InlineChat } from "./InlineChat";
import { relativeTime } from "./labels";

const EVENTS: Record<string, { label: string; tone: Tone }> = {
  STATE_PENDING: { label: "Back", tone: "amber" },
  STATE_APPROVED: { label: "Approved", tone: "mint" },
  STATE_REJECTED: { label: "Dismissed", tone: "muted" },
  STATE_SNOOZED: { label: "Later", tone: "sky" },
  CREATED: { label: "Opened", tone: "amber" },
  RECALCULATED: { label: "Updated", tone: "sky" },
};

interface Props {
  view: ViewKey;
}

export function RightRail({ view }: Props) {
  const intentsQ = useAllIntents();
  const history = auditHistory(intentsQ.data ?? [], 8);

  return (
    <aside className="rail" aria-label="History and advisor">
      <div className="rail-section">
        <div className="rail-section-head">
          <h3>Audit History</h3>
          <small>Newest first</small>
        </div>
        <div className="audit-list">
          {intentsQ.isError && <p className="empty-note">History is unavailable.</p>}
          {intentsQ.isSuccess && history.length === 0 && (
            <p className="empty-note">Your decisions will appear here.</p>
          )}
          {history.map((h) => {
            const event = EVENTS[h.event] ?? { label: h.event, tone: "muted" };
            return (
              <div key={`${h.ts}-${h.event}`} className="audit-item" title={h.note ?? undefined}>
                <span className={`audit-who tone-${event.tone}`}>{event.label}</span>
                <span className="audit-what">{h.title}</span>
                <span className="audit-when">{relativeTime(h.ts)}</span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="rail-section">
        <div className="rail-section-head">
          <h3>Commentary</h3>
          <small>Sample · fictional analysts</small>
        </div>
        <div className="rail-insights">
          {ANALYSTS.map((a) => (
            <article key={a.name} className="insight-item">
              <div className="insight-head">
                <span className={`insight-avatar tone-${a.avatarTone}`} aria-hidden="true">
                  {a.name.split(" ").map((s) => s[0]).join("").slice(0, 2)}
                </span>
                <div className="insight-meta">
                  <strong>{a.name}</strong>
                  <small>{a.role}</small>
                </div>
              </div>
              <p className="insight-quote">"{a.note}"</p>
            </article>
          ))}
        </div>
      </div>

      <InlineChat view={view} />
    </aside>
  );
}
