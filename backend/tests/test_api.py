def test_starts_with_a_pending_grocery_alert(client):
    intent = client.get("/api/intents/active").json()
    assert intent["signal"]["category"] == "FOOD_GROCERIES"
    assert intent["state"] == "PENDING"


def test_approving_clears_the_alert_and_is_audited(client):
    intent = client.get("/api/intents/active").json()
    approved = client.post(f"/api/intents/{intent['id']}/approve").json()
    assert approved["state"] == "APPROVED"
    assert [e["event"] for e in approved["auditLog"]] == ["CREATED", "STATE_APPROVED"]
    assert client.get("/api/intents/active").json() is None
    assert client.get("/api/severity").json()["level"] == "GREEN"


def test_unknown_values_are_rejected(client):
    assert client.post("/api/intents/nope/approve").status_code == 404
    assert client.get("/api/feed?origin=NOPE").status_code == 400
    assert client.post("/api/admin/seed", json={"seedKey": "wrong"}).status_code == 403


def test_profile_rejects_negative_amounts(client):
    profile = client.get("/api/profile").json()
    response = client.put("/api/profile", json={**profile, "commuteKmPerWeek": -5})
    assert response.status_code == 422
