"""
API routes for accounts, eco challenges, the leaderboard and pollution alerts.
"""

from __future__ import annotations

from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy.orm import Session

from app.models import ChallengeCompletion, CommunityAction, User, UserAlert, UserSession
from app.services import alerts as alert_service
from app.services import challenges as challenge_service
from app.services.auth import (
    check_rate_limit,
    clear_failures,
    create_session,
    current_token,
    delete_session,
    get_db,
    hash_password,
    optional_user,
    record_failure,
    require_user,
    verify_password,
)
from app.services.geo import LocationError, resolve_location

router = APIRouter(prefix="/api", tags=["accounts"])


# ---------------------------------------------------------------------------
# Schemas
# ---------------------------------------------------------------------------

class RegisterRequest(BaseModel):
    name: str = Field(min_length=1, max_length=80)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class ProfileUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=80)
    home_query: str | None = Field(default=None, max_length=120)
    home_lat: float | None = Field(default=None, ge=-90, le=90)
    home_lon: float | None = Field(default=None, ge=-180, le=180)
    clear_home: bool = False
    aqi_threshold: Literal[101, 201, 301, 401] | None = None
    heat_alerts: bool | None = None
    email_alerts: bool | None = None


class DeleteAccountRequest(BaseModel):
    password: str = Field(min_length=1, max_length=128)


def user_dict(user: User) -> dict:
    home = None
    if user.home_lat is not None and user.home_lon is not None:
        home = {"label": user.home_label, "query": user.home_query, "latitude": user.home_lat, "longitude": user.home_lon}
    return {
        "id": user.id,
        "name": user.name,
        "email": user.email,
        "created_at": user.created_at.isoformat() if user.created_at else None,
        "home": home,
        "aqi_threshold": user.aqi_threshold or 201,
        "heat_alerts": user.heat_alerts is not False,
        "email_alerts": bool(user.email_alerts),
        "email_available": alert_service.email_configured(),
    }


def _client_key(request: Request, email: str) -> str:
    host = request.client.host if request.client else "?"
    return f"{email.lower()}|{host}"


# ---------------------------------------------------------------------------
# Auth
# ---------------------------------------------------------------------------

@router.post("/auth/register")
def register(body: RegisterRequest, db: Session = Depends(get_db)):
    email = body.email.lower()
    existing = db.query(User).filter(User.email == email).first()
    if existing and existing.password_hash:
        raise HTTPException(status_code=409, detail="An account with this email already exists. Please sign in.")
    if existing:  # old row without a password (from version 1) – claim it
        existing.name = body.name.strip()
        existing.password_hash = hash_password(body.password)
        user = existing
    else:
        user = User(name=body.name.strip(), email=email, password_hash=hash_password(body.password))
        db.add(user)
    db.commit()
    db.refresh(user)
    return {"token": create_session(db, user), "user": user_dict(user)}


@router.post("/auth/login")
def login(body: LoginRequest, request: Request, db: Session = Depends(get_db)):
    key = _client_key(request, body.email)
    check_rate_limit(key)
    user = db.query(User).filter(User.email == body.email.lower()).first()
    if not user or not verify_password(body.password, user.password_hash):
        record_failure(key)
        raise HTTPException(status_code=401, detail="Wrong email or password.")
    clear_failures(key)
    return {"token": create_session(db, user), "user": user_dict(user)}


@router.post("/auth/logout")
def logout(token: str | None = Depends(current_token), db: Session = Depends(get_db)):
    if token:
        delete_session(db, token)
    return {"ok": True}


@router.get("/auth/me")
def me(user: User = Depends(require_user)):
    return user_dict(user)


@router.patch("/auth/me")
async def update_me(body: ProfileUpdate, user: User = Depends(require_user), db: Session = Depends(get_db)):
    user = db.merge(user)
    awarded = None
    if body.name is not None:
        user.name = body.name.strip()
    if body.clear_home:
        user.home_query = user.home_label = None
        user.home_lat = user.home_lon = None
    elif body.home_query or (body.home_lat is not None and body.home_lon is not None):
        try:
            loc = await resolve_location(body.home_query, body.home_lat, body.home_lon)
        except LocationError as error:
            raise HTTPException(status_code=404, detail=str(error)) from error
        user.home_query = body.home_query or f"{loc['latitude']}, {loc['longitude']}"
        user.home_label = loc["label"]
        user.home_lat = loc["latitude"]
        user.home_lon = loc["longitude"]
        try:
            challenge_service.complete(db, user, "setup-alerts")
            awarded = challenge_service.CHALLENGE_BY_ID["setup-alerts"].points
        except challenge_service.ChallengeError:
            pass
    if body.aqi_threshold is not None:
        user.aqi_threshold = body.aqi_threshold
    if body.heat_alerts is not None:
        user.heat_alerts = body.heat_alerts
    if body.email_alerts is not None:
        user.email_alerts = body.email_alerts
    db.commit()
    db.refresh(user)
    return {"user": user_dict(user), "points_awarded": awarded}


@router.delete("/auth/me")
def delete_me(body: DeleteAccountRequest, user: User = Depends(require_user), db: Session = Depends(get_db)):
    if not verify_password(body.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Wrong password.")
    uid = user.id
    db.query(UserSession).filter_by(user_id=uid).delete()
    db.query(ChallengeCompletion).filter_by(user_id=uid).delete()
    db.query(UserAlert).filter_by(user_id=uid).delete()
    db.query(CommunityAction).filter_by(user_id=uid).update({"user_id": None})
    db.query(User).filter_by(id=uid).delete()
    db.commit()
    return {"ok": True}


# ---------------------------------------------------------------------------
# Challenges
# ---------------------------------------------------------------------------

@router.get("/challenges")
def list_challenges(user: User | None = Depends(optional_user), db: Session = Depends(get_db)):
    return {
        "challenges": challenge_service.catalog(db, user),
        "stats": challenge_service.stats(db, user) if user else None,
    }


@router.post("/challenges/{challenge_id}/complete")
def complete_challenge(challenge_id: str, user: User = Depends(require_user), db: Session = Depends(get_db)):
    try:
        row = challenge_service.complete(db, user, challenge_id)
    except challenge_service.ChallengeError as error:
        raise HTTPException(status_code=400, detail=str(error)) from error
    return {"points": row.points, "stats": challenge_service.stats(db, user)}


@router.delete("/challenges/{challenge_id}/complete")
def undo_challenge(challenge_id: str, user: User = Depends(require_user), db: Session = Depends(get_db)):
    try:
        challenge_service.undo(db, user, challenge_id)
    except challenge_service.ChallengeError as error:
        raise HTTPException(status_code=400, detail=str(error)) from error
    return {"stats": challenge_service.stats(db, user)}


@router.get("/challenges/leaderboard")
def get_leaderboard(
    period: Literal["all", "week"] = "all",
    user: User | None = Depends(optional_user),
    db: Session = Depends(get_db),
):
    return challenge_service.leaderboard(db, user, period)


@router.get("/profile/stats")
def profile_stats(user: User = Depends(require_user), db: Session = Depends(get_db)):
    return challenge_service.stats(db, user)


# ---------------------------------------------------------------------------
# Alerts
# ---------------------------------------------------------------------------

@router.get("/alerts")
def get_alerts(user: User = Depends(require_user), db: Session = Depends(get_db)):
    return {
        "alerts": alert_service.list_alerts(db, user),
        "unread": alert_service.unread_count(db, user),
        "email_available": alert_service.email_configured(),
    }


@router.get("/alerts/check")
async def check_alerts(user: User = Depends(require_user), db: Session = Depends(get_db)):
    user = db.merge(user)
    try:
        return await alert_service.check_user(db, user)
    except Exception as error:  # noqa: BLE001
        print(f"[alerts] check failed: {error!r}")
        raise HTTPException(status_code=503, detail="Live data is unavailable right now.") from error


@router.post("/alerts/read")
def read_alerts(user: User = Depends(require_user), db: Session = Depends(get_db)):
    alert_service.mark_all_read(db, user)
    return {"unread": 0}
