import pytest

import chat
import store as store_module
from news_pressure import PressureStore
from news_rules import categorize
from store import store


def active(client):
    return client.get("/api/intents/active").json()


def seed(client, key):
    return client.post("/api/admin/seed", json={"seedKey": "demo-seed", "intentSeed": key}).json()


def test_profile_changes_update_the_open_alert(client):
    before = active(client)
    profile = client.get("/api/profile").json()
    client.put("/api/profile", json={**profile, "dependents": 0})
    after = active(client)
    assert before["impact"]["monthlyCadHigh"] == 74
    assert after["impact"]["monthlyCadHigh"] == 37
    assert after["auditLog"][-1]["event"] == "RECALCULATED"


def test_profile_changes_leave_decided_alerts_alone(client):
    decided = client.post(f"/api/intents/{active(client)['id']}/approve").json()
    profile = client.get("/api/profile").json()
    client.put("/api/profile", json={**profile, "dependents": 0})
    assert client.get("/api/intents").json()[0] == decided


@pytest.mark.parametrize("key", ["food", "fuel"])
def test_advice_stays_inside_the_calculated_range(client, key):
    intent = seed(client, key)
    amount = int(intent["narrative"]["recommendedAction"].split("$")[1].split()[0])
    assert intent["impact"]["monthlyCadLow"] <= amount <= intent["impact"]["monthlyCadHigh"]


def test_advice_without_a_cost_asks_for_nothing(client):
    profile = client.get("/api/profile").json()
    client.put("/api/profile", json={**profile, "commuteKmPerWeek": 0})
    assert seed(client, "fuel")["narrative"]["recommendedAction"] == "No extra buffer needed"


def test_later_brings_the_alert_back(client, monkeypatch):
    intent = active(client)
    client.post(f"/api/intents/{intent['id']}/snooze", json={"minutes": 30})
    assert active(client) is None

    real_now = store_module._now
    monkeypatch.setattr(
        store_module, "_now", lambda: real_now() + store_module.timedelta(minutes=31)
    )
    assert active(client)["id"] == intent["id"]


def test_a_decision_is_final(client):
    intent = active(client)
    client.post(f"/api/intents/{intent['id']}/reject")
    response = client.post(f"/api/intents/{intent['id']}/approve")
    assert response.status_code == 409
    assert store.intents[intent["id"]].state == "REJECTED"


def test_pressure_halves_after_one_half_life():
    pressure = PressureStore(half_life_s=100)
    pressure._events["x"] = [1000.0]
    assert pressure.score("x", now=1000) == 1
    assert pressure.score("x", now=1100) == pytest.approx(0.5)


def test_plural_keywords_are_recognised():
    assert categorize("New tariffs announced")[0] == "FOOD_GROCERIES"
    assert categorize("Cost of imports climbs")[0] == "TRADE_GOODS_REPAIRS"


def test_rate_limit_cannot_be_dodged_with_a_forged_header(client, monkeypatch):
    async def offline(*_args, **_kwargs):
        raise chat.httpx.ConnectError("no model in tests")

    monkeypatch.setattr(chat.httpx.AsyncClient, "post", offline)
    codes = [
        client.post(
            "/api/chat", json={"message": "hi"}, headers={"X-Forwarded-For": f"10.0.0.{i}"}
        ).status_code
        for i in range(chat.CHAT_RATE_LIMIT + 1)
    ]
    assert codes[-1] == 429
