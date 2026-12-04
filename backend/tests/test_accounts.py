"""Accounts, eco challenges, leaderboard and pollution alerts."""

import uuid
from datetime import date, timedelta

import httpx

from conftest import client, fake_air
from app.database import SessionLocal
from app.models import User
from app.services import alerts as alert_service
from app.services import challenges as challenge_service
from app.services import environment


def new_user(name="Aammat Ul Fatima", password="green-planet-1"):
    email = f"{uuid.uuid4().hex[:8]}@example.com"
    r = client.post("/api/auth/register", json={"name": name, "email": email, "password": password})
    assert r.status_code == 200, r.text
    data = r.json()
    return {"email": email, "password": password, "token": data["token"], "user": data["user"],
            "h": {"Authorization": f"Bearer {data['token']}"}}


# ---------------------------------------------------------------------------
# Auth
# ---------------------------------------------------------------------------

def test_register_login_me_logout():
    u = new_user()
    assert u["user"]["name"] == "Aammat Ul Fatima" and u["user"]["home"] is None

    me = client.get("/api/auth/me", headers=u["h"])
    assert me.status_code == 200 and me.json()["email"] == u["email"]

    # password is stored hashed, never in plain text
    with SessionLocal() as db:
        stored = db.query(User).filter_by(email=u["email"]).one().password_hash
    assert stored.startswith("pbkdf2_sha256$") and u["password"] not in stored

    login = client.post("/api/auth/login", json={"email": u["email"].upper(), "password": u["password"]})
    assert login.status_code == 200
    token2 = login.json()["token"]

    assert client.post("/api/auth/logout", headers={"Authorization": f"Bearer {token2}"}).status_code == 200
    assert client.get("/api/auth/me", headers={"Authorization": f"Bearer {token2}"}).status_code == 401
    assert client.get("/api/auth/me", headers=u["h"]).status_code == 200  # other session still valid


def test_auth_errors_and_rate_limit():
    u = new_user()
    dup = client.post("/api/auth/register", json={"name": "X", "email": u["email"], "password": "another-pass"})
    assert dup.status_code == 409
    short = client.post("/api/auth/register", json={"name": "X", "email": "x@example.com", "password": "short"})
    assert short.status_code == 422
    assert client.get("/api/auth/me").status_code == 401
    assert client.get("/api/auth/me", headers={"Authorization": "Bearer nope"}).status_code == 401

    for _ in range(8):
        assert client.post("/api/auth/login", json={"email": u["email"], "password": "wrong-pass"}).status_code == 401
    blocked = client.post("/api/auth/login", json={"email": u["email"], "password": u["password"]})
    assert blocked.status_code == 429


def test_delete_account_needs_password():
    u = new_user()
    assert client.request("DELETE", "/api/auth/me", headers=u["h"], json={"password": "wrong"}).status_code == 401
    assert client.request("DELETE", "/api/auth/me", headers=u["h"], json={"password": u["password"]}).status_code == 200
    assert client.get("/api/auth/me", headers=u["h"]).status_code == 401


# ---------------------------------------------------------------------------
# Challenges
# ---------------------------------------------------------------------------

def test_challenges_points_and_no_double_counting():
    u = new_user()
    guest = client.get("/api/challenges").json()
    assert guest["stats"] is None and len(guest["challenges"]) >= 15

    r = client.post("/api/challenges/short-shower/complete", headers=u["h"])
    assert r.status_code == 200 and r.json()["points"] == 10
    again = client.post("/api/challenges/short-shower/complete", headers=u["h"])
    assert again.status_code == 400  # once per day

    client.post("/api/challenges/reusable-bottle/complete", headers=u["h"])
    client.post("/api/challenges/plant-tree/complete", headers=u["h"])
    stats = client.get("/api/profile/stats", headers=u["h"]).json()
    assert stats["points"] == 65 and stats["level"]["name"] == "Sprout"
    assert stats["impact"] == {"water_l": 40, "co2_kg": 0.0, "plastic": 1}
    assert stats["streak"] == 1
    badges = {b["id"]: b["earned"] for b in stats["badges"]}
    assert badges["first-step"] and not badges["century"]

    listed = {c["id"]: c for c in client.get("/api/challenges", headers=u["h"]).json()["challenges"]}
    assert listed["short-shower"]["done"] and not listed["tap-off"]["done"]

    undo = client.delete("/api/challenges/short-shower/complete", headers=u["h"])
    assert undo.status_code == 200 and undo.json()["stats"]["points"] == 55
    assert client.post("/api/challenges/not-a-challenge/complete", headers=u["h"]).status_code == 400
    assert client.post("/api/challenges/tap-off/complete").status_code == 401


def test_streaks_badges_and_leaderboard():
    u = new_user(name="Syed Khaja Moinuddin")
    today = date.today()
    with SessionLocal() as db:
        user = db.query(User).filter_by(email=u["email"]).one()
        for i in range(7):  # a 7-day streak of daily challenges
            day = today - timedelta(days=i)
            challenge_service.complete(db, user, "green-commute", day)
            challenge_service.complete(db, user, "short-shower", day)
        stats = challenge_service.stats(db, user, today)
    assert stats["streak"] == 7 and stats["best_streak"] == 7
    assert stats["points"] == 7 * 25
    earned = {b["id"] for b in stats["badges"] if b["earned"]}
    assert {"streak-3", "streak-7", "century"} <= earned
    assert stats["impact"]["co2_kg"] == 7.0 and stats["impact"]["water_l"] == 280

    board = client.get("/api/challenges/leaderboard", headers=u["h"]).json()
    assert board["top"][0]["name"] == "Syed M." and board["top"][0]["is_you"]
    assert board["you"]["rank"] == 1
    week = client.get("/api/challenges/leaderboard?period=week").json()
    assert week["period"] == "week" and week["you"] is None


def test_community_post_awards_challenge_when_signed_in():
    u = new_user()
    client.post("/api/community/actions", headers=u["h"], json={"name": "A", "city": "Hyd", "text": "Cleanup"})
    listed = {c["id"]: c for c in client.get("/api/challenges", headers=u["h"]).json()["challenges"]}
    assert listed["share-action"]["done"]


# ---------------------------------------------------------------------------
# Alerts
# ---------------------------------------------------------------------------

def test_home_location_awards_points_and_alerts(mocked_services):
    u = new_user()
    assert client.get("/api/alerts/check", headers=u["h"]).json()["configured"] is False

    r = client.patch("/api/auth/me", headers=u["h"], json={"home_query": "500032", "aqi_threshold": 101})
    body = r.json()
    assert r.status_code == 200 and body["points_awarded"] == 20
    assert body["user"]["home"]["label"].startswith("500032")
    assert body["user"]["aqi_threshold"] == 101

    check = client.get("/api/alerts/check", headers=u["h"]).json()
    kinds = {a["kind"] for a in check["active"]}
    # fake data: AQI 92 now (below 101), but feels like 36 °C -> heat warning
    assert "heat" in kinds and "aqi_now" not in kinds
    assert len(check["new"]) == len(check["active"]) and check["unread"] == len(check["active"])

    # same day again: no duplicate alerts
    again = client.get("/api/alerts/check", headers=u["h"]).json()
    assert again["new"] == [] and again["unread"] == check["unread"]

    listed = client.get("/api/alerts", headers=u["h"]).json()
    assert len(listed["alerts"]) == check["unread"]
    client.post("/api/alerts/read", headers=u["h"])
    assert client.get("/api/alerts", headers=u["h"]).json()["unread"] == 0


def test_bad_air_triggers_danger_alert(mocked_services):
    def very_bad_air(request):
        resp = fake_air(request)
        data = resp.json()
        data["hourly"]["pm2_5"] = [300.0] * len(data["hourly"]["time"])
        return httpx.Response(200, json=data)

    mocked_services.get("https://air-quality-api.open-meteo.com/v1/air-quality").mock(side_effect=very_bad_air)
    environment._cache.clear()
    u = new_user()
    client.patch("/api/auth/me", headers=u["h"], json={"home_lat": 28.61, "home_lon": 77.21, "heat_alerts": False})
    check = client.get("/api/alerts/check", headers=u["h"]).json()
    now = next(a for a in check["active"] if a["kind"] == "aqi_now")
    assert now["level"] == "danger" and "Severe" in now["title"]
    assert not any(a["kind"] == "heat" for a in check["active"])  # heat alerts switched off


def test_alert_email(monkeypatch):
    u = new_user()
    client.patch("/api/auth/me", headers=u["h"], json={"home_query": "110001", "email_alerts": True})
    client.get("/api/alerts/check", headers=u["h"])
    sent = []
    monkeypatch.setenv("SMTP_HOST", "smtp.example.com")
    monkeypatch.setenv("SMTP_FROM", "alerts@example.com")
    monkeypatch.setattr(alert_service, "send_email", lambda to, subject, body: sent.append((to, subject, body)))
    with SessionLocal() as db:
        user = db.query(User).filter_by(email=u["email"]).one()
        assert alert_service.email_new_alerts(db, user) >= 1
        assert alert_service.email_new_alerts(db, user) == 0  # not sent twice
    assert sent[0][0] == u["email"] and "Eco Report" in sent[0][2]
    assert client.get("/api/auth/me", headers=u["h"]).json()["email_available"] is True

