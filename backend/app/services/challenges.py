"""
Eco challenges: small real-life actions that earn points.

* daily challenges can be completed once per day,
  weekly ones once per ISO week, one-time ones once ever.
* Points add up to levels (Seedling -> Earth Guardian), consecutive active
  days make a streak, and badges unlock automatically.
* "Impact" figures are rough, conservative estimates to make the effect of
  small actions visible - not precise measurements.
"""

from __future__ import annotations

from collections import Counter, defaultdict
from dataclasses import dataclass, field
from datetime import date, timedelta

from sqlalchemy import func
from sqlalchemy.orm import Session

from app.models import ChallengeCompletion, User
from app.services.auth import public_name


@dataclass(frozen=True)
class Challenge:
    id: str
    title: str
    description: str
    category: str      # water | waste | transport | energy | food | microfiber | soil | air | community
    frequency: str     # daily | weekly | once
    points: int
    icon: str          # lucide icon name used by the frontend
    impact: dict = field(default_factory=dict)  # water_l, co2_kg, plastic
    impact_text: str = ""


CHALLENGES: list[Challenge] = [
    # ---------------- daily ----------------
    Challenge("short-shower", "5-minute shower", "Keep your shower to 5 minutes (or use one bucket).",
              "water", "daily", 10, "ShowerHead", {"water_l": 40}, "≈40 L of water saved"),
    Challenge("tap-off", "Tap off while brushing", "Turn the tap off while brushing your teeth.",
              "water", "daily", 5, "Droplets", {"water_l": 20}, "≈20 L of water saved"),
    Challenge("reusable-bottle", "Reusable bottle", "Carry your own water bottle instead of buying one.",
              "waste", "daily", 5, "GlassWater", {"plastic": 1}, "1 plastic bottle avoided"),
    Challenge("cloth-bag", "Say no to plastic bags", "Use a cloth bag for shopping today.",
              "waste", "daily", 5, "ShoppingBag", {"plastic": 2}, "≈2 plastic bags avoided"),
    Challenge("segregate", "Separate your waste", "Keep wet, dry and recyclable waste apart today.",
              "waste", "daily", 10, "Recycle", {}, "Helps recycling and composting"),
    Challenge("green-commute", "Walk, cycle or take the bus", "Replace one motor trip with walking, cycling or public transport.",
              "transport", "daily", 15, "Bike", {"co2_kg": 1.0}, "≈1 kg CO₂ avoided"),
    Challenge("switch-off", "Switch off what you don't use", "Lights, fans, AC and chargers off when you leave a room.",
              "energy", "daily", 5, "Lightbulb", {"co2_kg": 0.2}, "≈0.2 kg CO₂ avoided"),
    Challenge("plant-meal", "One plant-based meal", "Eat one fully plant-based meal today.",
              "food", "daily", 10, "Salad", {"co2_kg": 0.5}, "≈0.5 kg CO₂ avoided"),
    Challenge("zero-food-waste", "Zero food waste", "Finish your plate and store leftovers – nothing thrown away.",
              "food", "daily", 10, "Utensils", {"co2_kg": 0.3}, "Less food rotting in landfills"),
    Challenge("check-air", "Check the air before going out", "Open your Eco Report and pick the cleanest time to be outside.",
              "air", "daily", 5, "Wind", {}, "Protects your lungs"),
    # ---------------- weekly ----------------
    Challenge("cold-full-wash", "Cold, full-load laundry", "Wash a full load of clothes in cold water.",
              "microfiber", "weekly", 15, "WashingMachine", {"co2_kg": 0.5}, "Fewer microfibres + less energy"),
    Challenge("line-dry", "Line-dry your clothes", "Dry laundry in the air instead of a tumble dryer.",
              "microfiber", "weekly", 15, "Shirt", {"co2_kg": 1.0}, "≈1 kg CO₂ avoided, fewer microfibres"),
    Challenge("compost", "Compost kitchen scraps", "Put vegetable and fruit peels in a compost bin or pit.",
              "soil", "weekly", 20, "Sprout", {}, "Feeds the soil instead of landfill"),
    Challenge("reuse-water", "Reuse RO / AC water", "Use RO reject water or AC water for plants or mopping.",
              "water", "weekly", 15, "Waves", {"water_l": 20}, "≈20 L of water reused"),
    Challenge("share-action", "Inspire someone", "Share an eco action on the community board.",
              "community", "weekly", 10, "MessageCircle", {}, "Ideas spread"),
    Challenge("no-burning", "No open burning", "Don't burn leaves or waste – and tell others why.",
              "air", "weekly", 15, "Flame", {}, "Cleaner air for your street"),
    # ---------------- one-time ----------------
    Challenge("plant-tree", "Plant a tree", "Plant a tree (or adopt and care for one).",
              "soil", "once", 50, "TreePine", {}, "Shade, cleaner air and healthier soil for decades"),
    Challenge("fix-leak", "Fix a leaking tap", "Repair a dripping tap or running toilet at home.",
              "water", "once", 30, "Wrench", {}, "A slow drip wastes thousands of litres a year"),
    Challenge("microfiber-filter", "Catch microfibres", "Start using a microfibre-catching laundry bag or filter.",
              "microfiber", "once", 40, "Filter", {}, "Stops fibres reaching rivers and oceans"),
    Challenge("setup-alerts", "Set up pollution alerts", "Save your home location to get air and heat alerts.",
              "air", "once", 20, "BellRing", {}, "Know before you go"),
]

CHALLENGE_BY_ID = {c.id: c for c in CHALLENGES}

LEVELS = [
    (0, "Seedling"),
    (50, "Sprout"),
    (150, "Sapling"),
    (350, "Young Tree"),
    (700, "Forest"),
    (1200, "Earth Guardian"),
]

BADGES = [
    {"id": "first-step", "title": "First step", "description": "Complete your first challenge", "icon": "Footprints"},
    {"id": "streak-3", "title": "On a roll", "description": "3-day streak", "icon": "Flame"},
    {"id": "streak-7", "title": "Week of green", "description": "7-day streak", "icon": "CalendarCheck"},
    {"id": "water-saver", "title": "Water saver", "description": "10 water challenges", "icon": "Droplets"},
    {"id": "plastic-free", "title": "Plastic fighter", "description": "10 waste challenges", "icon": "Recycle"},
    {"id": "green-commuter", "title": "Green commuter", "description": "10 green trips", "icon": "Bike"},
    {"id": "microfiber-fighter", "title": "Microfibre fighter", "description": "5 laundry challenges", "icon": "Shirt"},
    {"id": "soil-guardian", "title": "Soil guardian", "description": "3 soil challenges", "icon": "Sprout"},
    {"id": "all-rounder", "title": "All-rounder", "description": "Challenges in 6 different categories", "icon": "Sparkles"},
    {"id": "century", "title": "Century", "description": "100 points", "icon": "Award"},
    {"id": "eco-hero", "title": "Eco hero", "description": "500 points", "icon": "Trophy"},
]


class ChallengeError(ValueError):
    pass


def period_for(challenge: Challenge, day: date) -> str:
    if challenge.frequency == "daily":
        return day.isoformat()
    if challenge.frequency == "weekly":
        year, week, _ = day.isocalendar()
        return f"{year}-W{week:02d}"
    return "once"


def level_for(points: int) -> dict:
    current = LEVELS[0]
    nxt = None
    for i, lvl in enumerate(LEVELS):
        if points >= lvl[0]:
            current = lvl
            nxt = LEVELS[i + 1] if i + 1 < len(LEVELS) else None
    progress = 100 if not nxt else round((points - current[0]) / (nxt[0] - current[0]) * 100)
    return {
        "name": current[1],
        "min_points": current[0],
        "next_name": nxt[1] if nxt else None,
        "next_points": nxt[0] if nxt else None,
        "progress_pct": progress,
    }


def complete(db: Session, user: User, challenge_id: str, today: date | None = None) -> ChallengeCompletion:
    challenge = CHALLENGE_BY_ID.get(challenge_id)
    if not challenge:
        raise ChallengeError("Unknown challenge.")
    today = today or date.today()
    period = period_for(challenge, today)
    exists = (
        db.query(ChallengeCompletion)
        .filter_by(user_id=user.id, challenge_id=challenge.id, period=period)
        .first()
    )
    if exists:
        when = {"daily": "today", "weekly": "this week", "once": "already"}[challenge.frequency]
        raise ChallengeError(f"You have done this challenge {when}. 🎉")
    row = ChallengeCompletion(
        user_id=user.id, challenge_id=challenge.id, period=period, completed_on=today, points=challenge.points
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return row


def undo(db: Session, user: User, challenge_id: str, today: date | None = None) -> None:
    challenge = CHALLENGE_BY_ID.get(challenge_id)
    if not challenge:
        raise ChallengeError("Unknown challenge.")
    period = period_for(challenge, today or date.today())
    deleted = (
        db.query(ChallengeCompletion)
        .filter_by(user_id=user.id, challenge_id=challenge.id, period=period)
        .delete()
    )
    db.commit()
    if not deleted:
        raise ChallengeError("Nothing to undo.")


def _streaks(days: set[date], today: date) -> tuple[int, int]:
    """(current streak ending today or yesterday, best streak ever)."""
    if not days:
        return 0, 0
    best = run = 0
    prev = None
    for d in sorted(days):
        run = run + 1 if prev and d - prev == timedelta(days=1) else 1
        best = max(best, run)
        prev = d
    current = 0
    cursor = today if today in days else today - timedelta(days=1)
    while cursor in days:
        current += 1
        cursor -= timedelta(days=1)
    return current, best


def catalog(db: Session, user: User | None, today: date | None = None) -> list[dict]:
    today = today or date.today()
    done_periods: set[tuple[str, str]] = set()
    counts: Counter = Counter()
    if user:
        for cid, period in db.query(ChallengeCompletion.challenge_id, ChallengeCompletion.period).filter_by(user_id=user.id):
            done_periods.add((cid, period))
            counts[cid] += 1
    return [
        {
            "id": c.id,
            "title": c.title,
            "description": c.description,
            "category": c.category,
            "frequency": c.frequency,
            "points": c.points,
            "icon": c.icon,
            "impact_text": c.impact_text,
            "done": (c.id, period_for(c, today)) in done_periods,
            "times_completed": counts[c.id],
        }
        for c in CHALLENGES
    ]


def stats(db: Session, user: User, today: date | None = None) -> dict:
    today = today or date.today()
    rows = db.query(ChallengeCompletion).filter_by(user_id=user.id).all()
    points = sum(r.points for r in rows)
    week_start = today - timedelta(days=today.weekday())
    week_points = sum(r.points for r in rows if r.completed_on >= week_start)
    days = {r.completed_on for r in rows}
    current_streak, best_streak = _streaks(days, today)

    impact = defaultdict(float)
    by_category: Counter = Counter()
    for r in rows:
        c = CHALLENGE_BY_ID.get(r.challenge_id)
        if not c:
            continue
        by_category[c.category] += 1
        for k, v in c.impact.items():
            impact[k] += v

    earned = set()
    if rows:
        earned.add("first-step")
    if best_streak >= 3:
        earned.add("streak-3")
    if best_streak >= 7:
        earned.add("streak-7")
    if by_category["water"] >= 10:
        earned.add("water-saver")
    if by_category["waste"] >= 10:
        earned.add("plastic-free")
    if by_category["transport"] >= 10:
        earned.add("green-commuter")
    if by_category["microfiber"] >= 5:
        earned.add("microfiber-fighter")
    if by_category["soil"] >= 3:
        earned.add("soil-guardian")
    if len(by_category) >= 6:
        earned.add("all-rounder")
    if points >= 100:
        earned.add("century")
    if points >= 500:
        earned.add("eco-hero")

    daily_points = defaultdict(int)
    for r in rows:
        if r.completed_on > today - timedelta(days=30):
            daily_points[r.completed_on] += r.points
    history = [
        {"date": (today - timedelta(days=i)).isoformat(), "points": daily_points[today - timedelta(days=i)]}
        for i in range(29, -1, -1)
    ]

    return {
        "points": points,
        "week_points": week_points,
        "level": level_for(points),
        "streak": current_streak,
        "best_streak": best_streak,
        "completed": len(rows),
        "impact": {
            "water_l": round(impact["water_l"]),
            "co2_kg": round(impact["co2_kg"], 1),
            "plastic": round(impact["plastic"]),
        },
        "by_category": dict(by_category),
        "badges": [{**b, "earned": b["id"] in earned} for b in BADGES],
        "history": history,
        "rank": rank_of(db, user),
    }


def _totals(db: Session, since: date | None = None):
    q = db.query(ChallengeCompletion.user_id, func.sum(ChallengeCompletion.points).label("pts"))
    if since:
        q = q.filter(ChallengeCompletion.completed_on >= since)
    return q.group_by(ChallengeCompletion.user_id).order_by(func.sum(ChallengeCompletion.points).desc())


def rank_of(db: Session, user: User) -> int | None:
    for i, (uid, _) in enumerate(_totals(db).all(), start=1):
        if uid == user.id:
            return i
    return None


def leaderboard(db: Session, user: User | None, period: str = "all", limit: int = 10, today: date | None = None) -> dict:
    today = today or date.today()
    since = today - timedelta(days=today.weekday()) if period == "week" else None
    rows = _totals(db, since).all()
    users = {u.id: u for u in db.query(User).filter(User.id.in_([r[0] for r in rows[:limit]] or [-1]))}
    top = []
    for i, (uid, pts) in enumerate(rows[:limit], start=1):
        u = users.get(uid)
        if not u:
            continue
        top.append(
            {
                "rank": i,
                "name": public_name(u.name),
                "points": int(pts or 0),
                "level": level_for(int(pts or 0))["name"] if period == "all" else None,
                "is_you": bool(user and uid == user.id),
            }
        )
    you = None
    if user:
        for i, (uid, pts) in enumerate(rows, start=1):
            if uid == user.id:
                you = {"rank": i, "points": int(pts or 0)}
    return {"period": period, "top": top, "you": you, "players": len(rows)}
