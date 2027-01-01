import { useState } from "react";
import { useSaveProfile } from "../hooks/useProfile";
import type { HousingType, UserProfile } from "../types/api";

const INCOME_BANDS = ["0-30000", "30000-60000", "60000-90000", "90000-130000", "130000+"];

const HOUSING: { value: HousingType; label: string }[] = [
  { value: "RENT", label: "Rent" },
  { value: "OWN_OUTRIGHT", label: "Own outright" },
  { value: "OTHER_FIXED_COST", label: "Other fixed cost" },
];

const STRESS = [
  { value: "groceries", label: "Groceries" },
  { value: "fuel", label: "Fuel and commute" },
  { value: "rent-utilities", label: "Rent and utilities" },
  { value: "job-risk", label: "Job risk" },
];

function bandLabel(band: string): string {
  return band
    .split("-")
    .map((part) => `$${part.replace(/\B(?=(\d{3})+(?!\d))/g, ",")}`)
    .join(" to ");
}

export function ProfileForm({ profile }: { profile: UserProfile }) {
  const [draft, setDraft] = useState(profile);
  const saveM = useSaveProfile();
  const changed = JSON.stringify(draft) !== JSON.stringify(profile);

  const set = (patch: Partial<UserProfile>) => {
    saveM.reset();
    setDraft((d) => ({ ...d, ...patch }));
  };

  // An emptied box is NaN while typing. The `required` check stops it being saved.
  const number = (key: "monthlyHousingCad" | "commuteKmPerWeek" | "dependents") => ({
    id: key,
    type: "number",
    min: 0,
    step: key === "dependents" ? 1 : "any",
    required: true,
    value: Number.isNaN(draft[key]) ? "" : draft[key],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) =>
      set({ [key]: e.target.valueAsNumber }),
  });

  const bands = INCOME_BANDS.includes(draft.incomeBand)
    ? INCOME_BANDS
    : [draft.incomeBand, ...INCOME_BANDS];

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        saveM.mutate(draft);
      }}
    >
      <div className="profile-meta">
        <div className="profile-row">
          <label htmlFor="dependents">Dependents</label>
          <input {...number("dependents")} />
        </div>
        <div className="profile-row">
          <label htmlFor="commuteKmPerWeek">Commute (km per week)</label>
          <input {...number("commuteKmPerWeek")} />
        </div>
        <div className="profile-row">
          <label htmlFor="housingType">Housing</label>
          <select
            id="housingType"
            value={draft.housingType}
            onChange={(e) => set({ housingType: e.target.value as HousingType })}
          >
            {HOUSING.map((h) => (
              <option key={h.value} value={h.value}>{h.label}</option>
            ))}
          </select>
        </div>
        <div className="profile-row">
          <label htmlFor="monthlyHousingCad">Housing cost (CAD per month)</label>
          <input {...number("monthlyHousingCad")} />
        </div>
        <div className="profile-row">
          <label htmlFor="incomeBand">Yearly income</label>
          <select
            id="incomeBand"
            value={draft.incomeBand}
            onChange={(e) => set({ incomeBand: e.target.value })}
          >
            {bands.map((b) => (
              <option key={b} value={b}>{bandLabel(b)}</option>
            ))}
          </select>
        </div>
        <div className="profile-row">
          <label htmlFor="sector">Work sector</label>
          <input
            id="sector"
            required
            maxLength={60}
            value={draft.sector}
            onChange={(e) => set({ sector: e.target.value })}
          />
        </div>
        <fieldset className="profile-row wide">
          <legend>Budget pressure</legend>
          <div className="profile-checks">
            {STRESS.map((s) => (
              <label key={s.value}>
                <input
                  type="checkbox"
                  checked={draft.stressTags.includes(s.value)}
                  onChange={(e) =>
                    set({
                      stressTags: e.target.checked
                        ? [...draft.stressTags, s.value]
                        : draft.stressTags.filter((t) => t !== s.value),
                    })
                  }
                />
                {s.label}
              </label>
            ))}
            <label>
              <input
                type="checkbox"
                checked={draft.gigMode}
                onChange={(e) => set({ gigMode: e.target.checked })}
              />
              Variable or gig income
            </label>
          </div>
        </fieldset>
      </div>
      <div className="profile-actions">
        <button type="submit" className="btn btn-primary" disabled={!changed || saveM.isPending}>
          {saveM.isPending ? "Saving…" : "Save profile"}
        </button>
        <span role="status">
          {saveM.isSuccess && !changed && "Saved. Open alerts were recalculated."}
        </span>
        {saveM.isError && (
          <span className="form-error" role="alert">
            Could not save. Your changes are still here.
          </span>
        )}
      </div>
    </form>
  );
}
