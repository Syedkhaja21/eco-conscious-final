"""
Accounts: password hashing, login sessions and the "current user" dependency.

* Passwords are hashed with PBKDF2-HMAC-SHA256 (Python standard library),
  a random salt per user and 240,000 iterations. Plain passwords are never stored.
* Login gives a random session token. The browser keeps the token; the
  database only keeps its SHA-256 hash, so a leaked database cannot be used
  to log in. Sessions last 30 days.
* Repeated wrong passwords are slowed down by a small in-memory rate limit.
"""

from __future__ import annotations

import hashlib
import hmac
import secrets
import time
from collections import defaultdict, deque
from datetime import datetime, timedelta, timezone

from fastapi import Depends, Header, HTTPException
from sqlalchemy.orm import Session

from app.database import SessionLocal
from app.models import User, UserSession

ITERATIONS = 240_000
SESSION_DAYS = 30
MAX_FAILED_LOGINS = 8          # per email+IP ...
FAILED_WINDOW_SECONDS = 15 * 60  # ... in 15 minutes


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


# ---------------------------------------------------------------------------
# Passwords
# ---------------------------------------------------------------------------

def hash_password(password: str) -> str:
    salt = secrets.token_bytes(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, ITERATIONS)
    return f"pbkdf2_sha256${ITERATIONS}${salt.hex()}${digest.hex()}"


def verify_password(password: str, stored: str | None) -> bool:
    if not stored:
        return False
    try:
        algorithm, iterations, salt_hex, digest_hex = stored.split("$")
        if algorithm != "pbkdf2_sha256":
            return False
        digest = hashlib.pbkdf2_hmac(
            "sha256", password.encode("utf-8"), bytes.fromhex(salt_hex), int(iterations)
        )
        return hmac.compare_digest(digest.hex(), digest_hex)
    except (ValueError, TypeError):
        return False


# ---------------------------------------------------------------------------
# Sessions
# ---------------------------------------------------------------------------

def _token_hash(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def create_session(db: Session, user: User) -> str:
    token = secrets.token_urlsafe(32)
    db.add(
        UserSession(
            user_id=user.id,
            token_hash=_token_hash(token),
            expires_at=datetime.now(timezone.utc) + timedelta(days=SESSION_DAYS),
        )
    )
    db.commit()
    return token


def delete_session(db: Session, token: str) -> None:
    db.query(UserSession).filter(UserSession.token_hash == _token_hash(token)).delete()
    db.commit()


def _bearer(authorization: str | None) -> str | None:
    if authorization and authorization.lower().startswith("bearer "):
        token = authorization[7:].strip()
        return token or None
    return None


def user_from_token(db: Session, token: str | None) -> User | None:
    if not token:
        return None
    session = db.query(UserSession).filter(UserSession.token_hash == _token_hash(token)).first()
    if not session:
        return None
    expires = session.expires_at
    if expires.tzinfo is None:  # SQLite returns naive datetimes
        expires = expires.replace(tzinfo=timezone.utc)
    if expires < datetime.now(timezone.utc):
        db.delete(session)
        db.commit()
        return None
    return db.get(User, session.user_id)


def optional_user(
    authorization: str | None = Header(default=None), db: Session = Depends(get_db)
) -> User | None:
    return user_from_token(db, _bearer(authorization))


def require_user(
    authorization: str | None = Header(default=None), db: Session = Depends(get_db)
) -> User:
    user = user_from_token(db, _bearer(authorization))
    if not user:
        raise HTTPException(status_code=401, detail="Please sign in first.")
    return user


def current_token(authorization: str | None = Header(default=None)) -> str | None:
    return _bearer(authorization)


# ---------------------------------------------------------------------------
# Brute-force protection
# ---------------------------------------------------------------------------

_failed: dict[str, deque] = defaultdict(deque)


def check_rate_limit(key: str) -> None:
    attempts = _failed[key]
    now = time.monotonic()
    while attempts and now - attempts[0] > FAILED_WINDOW_SECONDS:
        attempts.popleft()
    if len(attempts) >= MAX_FAILED_LOGINS:
        raise HTTPException(status_code=429, detail="Too many wrong passwords. Try again in 15 minutes.")


def record_failure(key: str) -> None:
    _failed[key].append(time.monotonic())


def clear_failures(key: str) -> None:
    _failed.pop(key, None)


def public_name(name: str) -> str:
    """'Aammat Ul Fatima' -> 'Aammat F.' (used on the public leaderboard)."""
    parts = [p for p in name.split() if p]
    if not parts:
        return "Eco friend"
    return parts[0] if len(parts) == 1 else f"{parts[0]} {parts[-1][0].upper()}."
