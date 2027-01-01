import json
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Optional

from impact_engine import compute_impact, describe_action
from models import (
    AIIntent,
    AuditEntry,
    IntentNarrative,
    IntentState,
    UserProfile,
    WorldSignal,
)

DATA_DIR = Path(__file__).parent / "data"


def _now() -> datetime:
    return datetime.now(timezone.utc)


def _iso(moment: datetime) -> str:
    # Fixed precision, so that timestamps also sort correctly as text.
    return moment.isoformat(timespec="microseconds").replace("+00:00", "Z")


def now_iso() -> str:
    return _iso(_now())


class AlreadyDecided(Exception):
    """The alert was approved or dismissed, and that decision is final."""


class Store:
    def __init__(self) -> None:
        self.profile: UserProfile
        self.signals_by_id: dict[str, WorldSignal] = {}
        self.signals: list[WorldSignal] = []  # seed/fixture signals
        self.live_signals: list[WorldSignal] = []  # adapter-fed signals
        self.seeds: dict[str, dict] = {}
        self.intents: dict[str, AIIntent] = {}
        self._intent_counter = 0
        self._action_templates: dict[str, str] = {}
        self.load()

    def load(self) -> None:
        with (DATA_DIR / "profile.json").open() as f:
            self.profile = UserProfile.model_validate(json.load(f))

        with (DATA_DIR / "signals.json").open() as f:
            raw_signals = json.load(f)
        signals = [WorldSignal.model_validate(s) for s in raw_signals]
        signals.sort(key=lambda s: s.ts, reverse=True)
        self.signals = signals
        self.signals_by_id = {s.id: s for s in signals}

        with (DATA_DIR / "seeds.json").open() as f:
            self.seeds = json.load(f)

        self.intents = {}
        self._action_templates = {}
        self._intent_counter = 0
        self.create_intent_from_seed("food")

    def create_intent_from_seed(self, seed_key: str) -> AIIntent:
        seed = self.seeds.get(seed_key)
        if seed is None:
            raise KeyError(f"unknown seed: {seed_key}")
        signal = self.signals_by_id.get(seed["signalId"])
        if signal is None:
            raise KeyError(f"seed references unknown signal: {seed['signalId']}")
        # Auto-snooze any prior PENDING intent so /api/severity reflects only
        # the freshly seeded scenario (otherwise old PENDINGs stack up and
        # severity stays RED forever).
        for prior in list(self.intents.values()):
            if prior.state == "PENDING":
                self.transition(prior.id, "SNOOZED", note="auto-snoozed by new seed")
        return self._create_intent(
            signal=signal,
            causal_chain=seed["causalChain"],
            recommended_action=seed["recommendedAction"],
            seed_key=seed_key,
        )

    def _create_intent(
        self,
        signal: WorldSignal,
        causal_chain: str,
        recommended_action: str,
        seed_key: Optional[str] = None,
    ) -> AIIntent:
        self._intent_counter += 1
        ts = now_iso()
        impact = compute_impact(signal.category, self.profile)
        intent = AIIntent(
            id=f"intent_{self._intent_counter:03d}",
            signal=signal,
            impact=impact,
            narrative=IntentNarrative(
                causalChain=causal_chain,
                recommendedAction=describe_action(recommended_action, impact),
            ),
            state="PENDING",
            createdAt=ts,
            updatedAt=ts,
            auditLog=[
                AuditEntry(
                    ts=ts,
                    event="CREATED",
                    note=f"Seeded from key={seed_key}" if seed_key else "Created",
                )
            ],
        )
        self.intents[intent.id] = intent
        self._action_templates[intent.id] = recommended_action
        return intent

    def list_signals(self, origin: Optional[str] = None) -> list[WorldSignal]:
        # Live adapter signals take precedence; fall back to fixtures so the
        # demo always shows *something* even if the APIs are cold.
        merged: list[WorldSignal] = []
        seen: set[str] = set()
        for s in self.live_signals:
            if s.id in seen:
                continue
            seen.add(s.id)
            merged.append(s)
        for s in self.signals:
            if s.id in seen:
                continue
            seen.add(s.id)
            merged.append(s)
        merged.sort(key=lambda s: s.ts, reverse=True)
        if origin is None:
            return merged
        return [s for s in merged if s.origin == origin]

    def replace_live_signals(self, new_signals: list[WorldSignal]) -> None:
        """Called by adapter cron after a successful fetch."""
        self.live_signals = list(new_signals)

    def _wake_snoozed(self) -> None:
        """Return alerts to PENDING once the time the user asked for has passed."""
        now = now_iso()
        for intent in self.intents.values():
            if intent.state == "SNOOZED" and intent.snoozedUntil and intent.snoozedUntil <= now:
                self.transition(intent.id, "PENDING", note="snooze ended")

    def list_intents(self, state: Optional[str] = None) -> list[AIIntent]:
        self._wake_snoozed()
        items = sorted(self.intents.values(), key=lambda i: i.createdAt, reverse=True)
        if state is None:
            return items
        return [i for i in items if i.state == state]

    def active_intent(self) -> Optional[AIIntent]:
        self._wake_snoozed()
        pending = [i for i in self.intents.values() if i.state == "PENDING"]
        pending.sort(key=lambda i: i.createdAt, reverse=True)
        return pending[0] if pending else None

    def transition(
        self,
        intent_id: str,
        new_state: IntentState,
        note: Optional[str] = None,
        snooze_minutes: Optional[int] = None,
    ) -> Optional[AIIntent]:
        intent = self.intents.get(intent_id)
        if intent is None:
            return None
        if intent.state in ("APPROVED", "REJECTED"):
            raise AlreadyDecided(intent.state)
        ts = now_iso()
        intent.state = new_state
        intent.snoozedUntil = (
            _iso(_now() + timedelta(minutes=snooze_minutes)) if snooze_minutes else None
        )
        intent.updatedAt = ts
        intent.auditLog.append(
            AuditEntry(ts=ts, event=f"STATE_{new_state}", note=note)
        )
        return intent

    def replace_profile(self, profile: UserProfile) -> UserProfile:
        self.profile = profile
        # Alerts still awaiting a decision must show this household's figures.
        # Decided ones keep the figures the user actually agreed to.
        for intent in self.intents.values():
            if intent.state not in ("PENDING", "SNOOZED"):
                continue
            impact = compute_impact(intent.signal.category, profile)
            if impact == intent.impact:
                continue
            intent.impact = impact
            intent.narrative.recommendedAction = describe_action(
                self._action_templates[intent.id], impact
            )
            intent.updatedAt = now_iso()
            intent.auditLog.append(
                AuditEntry(ts=intent.updatedAt, event="RECALCULATED", note="profile changed")
            )
        return self.profile

    def reset(self) -> None:
        self.load()


store = Store()
