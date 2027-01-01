import { SectionHeader } from "../components/SectionHeader";
import { useLiveData } from "../hooks/useLiveData";
import { usdTotalInCad } from "../lib/impact";
import { ACCOUNTS, ENVELOPES, HEATING, SUBS } from "../data/mocks";

const HouseIcon = (
  <svg viewBox="0 0 24 24">
    <path d="M3 11l9-7 9 7v9a2 2 0 0 1-2 2h-4v-7H9v7H5a2 2 0 0 1-2-2z" />
  </svg>
);

const FALLBACK_USDCAD = 1.41;

export function HouseholdScreen() {
  const usdCad = useLiveData().data?.tickerPrices.USDCAD ?? FALLBACK_USDCAD;

  return (
    <div>
      <SectionHeader
        icon={HouseIcon}
        title="Household"
        subtitle="Accounts, budget envelopes, and recurring exposure"
        pill="Sample data"
      />

      <div className="grid12">
        <article className="card col-6">
          <div className="card-row" style={{ marginBottom: 12 }}>
            <h2 className="card-title">Linked accounts</h2>
            <span className="sample-tag">No bank connected</span>
          </div>
          <div className="account-list">
            {ACCOUNTS.map((a) => (
              <div key={a.name} className="account-item">
                <small>{a.kind}</small>
                <strong>{a.name}</strong>
                <span className={`account-value${a.value.startsWith("−") ? " neg" : ""}`}>
                  {a.value}
                </span>
              </div>
            ))}
          </div>
        </article>

        <article className="card col-6">
          <div className="card-row" style={{ marginBottom: 12 }}>
            <h2 className="card-title">Budget envelopes · this month</h2>
          </div>
          <div className="envelope-list">
            {ENVELOPES.map((e) => {
              const pct = Math.min(100, Math.round((e.spent / e.cap) * 100));
              const tone = pct >= 90 ? "rose" : pct >= 75 ? "amber" : "mint";
              return (
                <div key={e.cat} className="envelope-item">
                  <div className="envelope-item-head">
                    <strong>{e.cat}</strong>
                    <span>
                      ${e.spent} <span className="cap">/ ${e.cap}</span>
                    </span>
                  </div>
                  <div className="bar-track">
                    <div className={`bar-fill tone-${tone}`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </article>

        <article className="card col-7">
          <div className="card-row" style={{ marginBottom: 12 }}>
            <h2 className="card-title">Recurring · USD subscription exposure</h2>
            <span style={{ fontSize: 11, color: "var(--text-dim)" }}>FX-sensitive</span>
          </div>
          <div className="subs-list">
            {SUBS.map((s) => (
              <div key={s.name} className="subs-item">
                <strong style={{ fontSize: 13 }}>{s.name}</strong>
                <span className="ccy">{s.ccy}</span>
                <span className="amt">${s.mo.toFixed(2)}/mo</span>
              </div>
            ))}
          </div>
          <div className="subs-foot">
            <span>USD total, converted at {usdCad.toFixed(2)}</span>
            <strong>≈ CAD {usdTotalInCad(SUBS, usdCad).toFixed(2)}/mo</strong>
          </div>
        </article>

        <article className="card col-5">
          <div className="card-row" style={{ marginBottom: 12 }}>
            <h2 className="card-title">Heating profile</h2>
          </div>
          <div className="heating-list">
            {HEATING.map((h) => (
              <div key={h.kind} className="heating-item">
                <strong>{h.kind}</strong>
                <small>{h.note}</small>
              </div>
            ))}
          </div>
        </article>
      </div>
    </div>
  );
}
