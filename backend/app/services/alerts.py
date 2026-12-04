"""
Pollution & heat alerts for signed-in users.

Every user can save a home location (pincode, coordinates or GPS) and an AQI
level. When the site is open, the browser asks /api/alerts/check every 30
minutes; new alerts appear in the bell and as browser notifications.

If SMTP settings are filled in backend/.env, a background task also checks all
users with e-mail alerts switched on (every ALERT_CHECK_MINUTES, default 60)
and e-mails them - so alerts arrive even when the website is closed, as long
as the backend is running.

At most one alert per kind per day is created (no spam).
"""

from __future__ import annotations

import asyncio
import os
import smtplib
import ssl
from datetime import date
from email.message import EmailMessage

from sqlalchemy.orm import Session

from app.database import SessionLocal
from app.models import User, UserAlert
from app.services.geo import describe_point
from app.services.report import build_report

AQI_LEVELS = {101: "Moderate", 201: "Poor", 301: "Very Poor", 401: "Severe"}

AQI_ADVICE = {
    "Moderate": "Sensitive people (asthma, heart disease, elderly, children) should limit long outdoor exertion.",
    "Poor": "Limit outdoor activity, avoid exercising near traffic and wear an N95 mask if you must go out.",
    "Very Poor": "Avoid outdoor exercise, keep windows closed during peak hours and use an air purifier if you have one.",
    "Severe": "Stay indoors as much as possible and follow official health advisories.",
}


def _home_location(user: User) -> dict | None:
    if user.home_lat is None or user.home_lon is None:
        return None
    loc = describe_point(user.home_lat, user.home_lon)
    loc["label"] = user.home_label or loc["label"]
    return loc


def evaluate(report: dict, user: User) -> list[dict]:
    """Turn an Eco Report into a list of alert conditions for this user."""
    threshold = user.aqi_threshold or 201
    place = (user.home_label or "your home").split(" · ")[0]
    found: list[dict] = []

    air = report["air"]["data"] if report["air"]["ok"] else None
    if air and air["aqi"]["value"] >= threshold:
        a = air["aqi"]
        found.append(
            {
                "kind": "aqi_now",
                "level": "danger" if a["value"] >= 301 else "warning",
                "title": f"Air quality is {a['category']} at {place} (AQI {a['value']})",
                "message": AQI_ADVICE.get(a["category"], "Limit time outdoors."),
            }
        )

    forecast = report["air_forecast"]["data"] if report["air_forecast"]["ok"] else None
    if forecast:
        today = date.today().isoformat()
        bad = [d for d in forecast["daily"] if d["date"] > today and d["aqi"] >= threshold]
        if bad:
            d = bad[0]
            found.append(
                {
                    "kind": "aqi_forecast",
                    "level": "warning",
                    "title": f"{d['category']} air expected on {d['date']} (AQI {d['aqi']})",
                    "message": "Plan outdoor activities for the cleanest hours – check your Eco Report.",
                }
            )

    weather = report["weather"]["data"] if report["weather"]["ok"] else None
    if weather and user.heat_alerts is not False:
        feels = weather.get("today_feels_max_c") or weather.get("feels_like_c")
        if feels is not None and feels >= 33:
            danger = feels >= 39
            found.append(
                {
                    "kind": "heat",
                    "level": "danger" if danger else "warning",
                    "title": f"{'Dangerous heat' if danger else 'Hot day'} at {place}: feels like {round(feels)} °C",
                    "message": "Drink water often, avoid the sun from 12–4 pm, and check on elderly neighbours."
                    if danger
                    else "Stay hydrated and take breaks in the shade.",
                }
            )
    return found


async def check_user(db: Session, user: User) -> dict:
    location = _home_location(user)
    if not location:
        return {"configured": False, "active": [], "new": [], "unread": unread_count(db, user)}

    report = await build_report(location)
    active = evaluate(report, user)
    today = date.today()
    new_alerts = []
    for cond in active:
        exists = db.query(UserAlert).filter_by(user_id=user.id, kind=cond["kind"], day=today).first()
        if exists:
            continue
        row = UserAlert(user_id=user.id, day=today, **cond)
        db.add(row)
        db.commit()
        db.refresh(row)
        new_alerts.append(alert_dict(row))

    air = report["air"]["data"] if report["air"]["ok"] else None
    weather = report["weather"]["data"] if report["weather"]["ok"] else None
    return {
        "configured": True,
        "home": location["label"],
        "aqi": air["aqi"] if air else None,
        "feels_like_c": weather.get("feels_like_c") if weather else None,
        "score": report["score"],
        "active": active,
        "new": new_alerts,
        "unread": unread_count(db, user),
    }


def alert_dict(a: UserAlert) -> dict:
    return {
        "id": a.id,
        "kind": a.kind,
        "level": a.level,
        "title": a.title,
        "message": a.message,
        "day": a.day.isoformat(),
        "is_read": a.is_read,
        "created_at": a.created_at.isoformat() if a.created_at else None,
    }


def unread_count(db: Session, user: User) -> int:
    return db.query(UserAlert).filter_by(user_id=user.id, is_read=False).count()


def list_alerts(db: Session, user: User, limit: int = 20) -> list[dict]:
    rows = (
        db.query(UserAlert)
        .filter_by(user_id=user.id)
        .order_by(UserAlert.created_at.desc(), UserAlert.id.desc())
        .limit(limit)
        .all()
    )
    return [alert_dict(a) for a in rows]


def mark_all_read(db: Session, user: User) -> None:
    db.query(UserAlert).filter_by(user_id=user.id, is_read=False).update({"is_read": True})
    db.commit()


# ---------------------------------------------------------------------------
# E-mail (optional)
# ---------------------------------------------------------------------------

def email_configured() -> bool:
    return bool(os.getenv("SMTP_HOST") and os.getenv("SMTP_FROM"))


def send_email(to: str, subject: str, body: str) -> None:
    host = os.getenv("SMTP_HOST", "")
    port = int(os.getenv("SMTP_PORT") or 587)
    user = os.getenv("SMTP_USER") or ""
    password = os.getenv("SMTP_PASSWORD") or ""
    msg = EmailMessage()
    msg["From"] = os.getenv("SMTP_FROM", user)
    msg["To"] = to
    msg["Subject"] = subject
    msg.set_content(body)
    context = ssl.create_default_context()
    if port == 465:
        with smtplib.SMTP_SSL(host, port, context=context, timeout=20) as smtp:
            if user:
                smtp.login(user, password)
            smtp.send_message(msg)
    else:
        with smtplib.SMTP(host, port, timeout=20) as smtp:
            smtp.starttls(context=context)
            if user:
                smtp.login(user, password)
            smtp.send_message(msg)


def email_new_alerts(db: Session, user: User) -> int:
    pending = db.query(UserAlert).filter_by(user_id=user.id, emailed=False).all()
    if not pending or not user.email_alerts or not email_configured():
        return 0
    lines = [f"Hi {user.name.split()[0]},", ""]
    for a in pending:
        lines += [f"• {a.title}", f"  {a.message}", ""]
    lines += ["Open your Eco Report: http://localhost:8080/report", "", "– Eco Conscious"]
    send_email(user.email, pending[0].title, "\n".join(lines))
    for a in pending:
        a.emailed = True
    db.commit()
    return len(pending)


async def alert_loop() -> None:
    """Background checker (runs only when SMTP is configured)."""
    minutes = max(15, int(os.getenv("ALERT_CHECK_MINUTES") or 60))
    await asyncio.sleep(60)
    while True:
        db = SessionLocal()
        try:
            users = db.query(User).filter(User.email_alerts.is_(True), User.home_lat.isnot(None)).all()
            for user in users:
                try:
                    await check_user(db, user)
                    await asyncio.to_thread(email_new_alerts, db, user)
                except Exception as error:  # noqa: BLE001 - one bad user must not stop the loop
                    print(f"[alerts] {user.email}: {error!r}")
        finally:
            db.close()
        await asyncio.sleep(minutes * 60)
