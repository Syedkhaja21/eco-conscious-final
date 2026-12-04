from sqlalchemy import Boolean, Column, Date, Integer, String, Text, Float, DateTime, ForeignKey, UniqueConstraint
from sqlalchemy.sql import func
from app.database import Base

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    email = Column(String(255), unique=True, nullable=False, index=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    # --- accounts (added in version 3) ---
    password_hash = Column(String(255), nullable=True)
    # home location used for pollution alerts
    home_query = Column(String(120), nullable=True)
    home_label = Column(String(200), nullable=True)
    home_lat = Column(Float, nullable=True)
    home_lon = Column(Float, nullable=True)
    aqi_threshold = Column(Integer, nullable=True, default=201)
    heat_alerts = Column(Boolean, nullable=True, default=True)
    email_alerts = Column(Boolean, nullable=True, default=False)


class EnvironmentalIssue(Base):
    __tablename__ = "environmental_issues"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(200), nullable=False)
    category = Column(String(100), nullable=False)
    description = Column(Text)
    severity = Column(String(50))
    causes = Column(Text)
    impacts = Column(Text)
    status = Column(String(50), default="active")
    created_at = Column(DateTime(timezone=True), server_default=func.now())


class IssueLocation(Base):
    __tablename__ = "issue_locations"

    id = Column(Integer, primary_key=True, index=True)
    issue_id = Column(Integer, ForeignKey("environmental_issues.id"), nullable=False)
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    country = Column(String(100))
    region = Column(String(100))
    severity = Column(String(50))


class Source(Base):
    __tablename__ = "sources"

    id = Column(Integer, primary_key=True, index=True)
    issue_id = Column(Integer, ForeignKey("environmental_issues.id"), nullable=False)
    organization = Column(String(200))
    title = Column(String(300))
    description = Column(Text)
    url = Column(String(500))
    image_url = Column(String(500))
    published_date = Column(DateTime(timezone=True))


class Solution(Base):
    __tablename__ = "solutions"

    id = Column(Integer, primary_key=True, index=True)
    issue_id = Column(Integer, ForeignKey("environmental_issues.id"), nullable=False)
    title = Column(String(200), nullable=False)
    description = Column(Text)
    action_type = Column(String(100))
    impact = Column(Text)


class Comment(Base):
    __tablename__ = "comments"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    issue_id = Column(Integer, ForeignKey("environmental_issues.id"), nullable=False)
    comment = Column(Text, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())


class Prediction(Base):
    __tablename__ = "predictions"

    id = Column(Integer, primary_key=True, index=True)
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    prediction = Column(String(100))
    risk_score = Column(Float)
    model_version = Column(String(50))
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    
class CommunityAction(Base):
    __tablename__ = "community_actions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    name = Column(String(100), nullable=False)
    city = Column(String(100), nullable=False)
    text = Column(Text, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    # Secret given only to the browser that created the post; needed to delete it.
    delete_token = Column(String(64), nullable=True)


class CommunityLike(Base):
    __tablename__ = "community_likes"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    action_id = Column(
        Integer,
        ForeignKey("community_actions.id"),
        nullable=False
    )
    created_at = Column(DateTime(timezone=True), server_default=func.now())


class CommunityComment(Base):
    __tablename__ = "community_comments"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    action_id = Column(
        Integer,
        ForeignKey("community_actions.id"),
        nullable=False
    )
    name = Column(String(100), nullable=False)
    comment = Column(Text, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())


# =========================================================
# Accounts, eco challenges and alerts (version 3)
# =========================================================

class UserSession(Base):
    """Login sessions. Only a SHA-256 hash of the token is stored."""
    __tablename__ = "user_sessions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    token_hash = Column(String(64), unique=True, nullable=False, index=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    expires_at = Column(DateTime(timezone=True), nullable=False)


class ChallengeCompletion(Base):
    __tablename__ = "challenge_completions"
    __table_args__ = (UniqueConstraint("user_id", "challenge_id", "period", name="uq_completion_period"),)

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    challenge_id = Column(String(60), nullable=False)
    # "2026-12-03" for daily, "2026-W49" for weekly, "once" for one-time challenges
    period = Column(String(20), nullable=False)
    completed_on = Column(Date, nullable=False)
    points = Column(Integer, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())


class UserAlert(Base):
    __tablename__ = "user_alerts"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    kind = Column(String(30), nullable=False)       # aqi_now | aqi_forecast | heat
    level = Column(String(20), nullable=False)      # warning | danger
    title = Column(String(200), nullable=False)
    message = Column(Text, nullable=False)
    day = Column(Date, nullable=False)              # one alert per kind per day
    is_read = Column(Boolean, nullable=False, default=False)
    emailed = Column(Boolean, nullable=False, default=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
