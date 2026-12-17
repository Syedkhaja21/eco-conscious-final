import asyncio
import os
import secrets
from contextlib import asynccontextmanager

from fastapi import FastAPI, Depends, Header, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from pydantic import BaseModel

from app.database import SessionLocal, engine, Base, ensure_schema
from app.models import (
    EnvironmentalIssue,
    IssueLocation,
    Source,
    CommunityAction,
    CommunityLike,
    CommunityComment,
)

Base.metadata.create_all(bind=engine)
ensure_schema()

from app.services.aqi_service import get_aqi, geocode_city
from app.ai.context import EnvironmentalContext
from app.ai.gemini_service import explain_issue
from app.ai.assistant import ChatRequest, chat as assistant_chat
from app.ai.providers import provider_statuses
from app.services.geo import LocationError, resolve_location, search_locations, describe_point
from app.services.heat_model import heat_for_location, model_summary
from app.services.report import build_report
from app.routers.accounts import router as accounts_router
from app.services import alerts as alert_service
from app.services import challenges as challenge_service
from app.services.auth import get_db, optional_user
from app.models import User


@asynccontextmanager
async def lifespan(_app):
    """Start the e-mail alert checker when SMTP is configured in backend/.env."""
    task = None
    if alert_service.email_configured() and (os.getenv("ALERTS_BACKGROUND") or "true").lower() != "false":
        task = asyncio.create_task(alert_service.alert_loop())
        print("[alerts] e-mail alert checker started")
    yield
    if task:
        task.cancel()


app = FastAPI(
    title="Eco Conscious Backend",
    description="Backend API for Eco Conscious",
    version="3.0.0",
    lifespan=lifespan,
)

app.include_router(accounts_router)


app.add_middleware(
    CORSMiddleware,
    allow_origins=["https://earth-aware.vercel.app", "https://eco-conscious-final.vercel.app"],
    # any port on this computer (Vite dev server, preview, etc.)
    allow_origin_regex=r"https?://(localhost|127\.0\.0\.1)(:\d+)?",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# get_db (one database session per request) lives in app/services/auth.py


@app.get("/")
def home():
    return {
        "message": "Eco Conscious Backend is running 🌍"
    }


@app.get("/health")
def health():
    return {
        "status": "healthy"
    }


@app.get("/issues")
def get_issues(db: Session = Depends(get_db)):
    return db.query(EnvironmentalIssue).all()


@app.get("/locations")
def get_locations(db: Session = Depends(get_db)):
    return db.query(IssueLocation).all()


@app.get("/sources")
def get_sources(db: Session = Depends(get_db)):
    sources = (
        db.query(Source, EnvironmentalIssue.category)
        .join(
            EnvironmentalIssue,
            Source.issue_id == EnvironmentalIssue.id
        )
        .all()
    )

    return [
        {
            "id": source.id,
            "organization": source.organization,
            "title": source.title,
            "description": source.description,
            "url": source.url,
            "image_url": source.image_url,
            "published_date": source.published_date,
            "category": category,
        }
        for source, category in sources
    ]


@app.get("/api/aqi")
async def get_aqi_data(
    latitude: float = Query(..., ge=-90, le=90),
    longitude: float = Query(..., ge=-180, le=180),
):
    """
    Get air-quality data and calculate CPCB AQI
    for a geographic location.
    """
    return await get_aqi(latitude, longitude)


@app.get("/api/geocode")
async def geocode_city_data(
    city: str = Query(..., min_length=1)
):
    """
    Convert a city name into geographic coordinates.
    """
    location = await geocode_city(city.strip())

    if not location:
        return {
            "found": False,
            "message": f"City '{city}' was not found.",
        }

    return {
        "found": True,
        "location": location,
    }


class AirQualityAIRequest(BaseModel):
    city: str
    aqi: int
    category: str
    dominant_pollutant: str
    pm10: float | None = None
    pm25: float | None = None
    no2: float | None = None
    so2: float | None = None
    o3: float | None = None
    co: float | None = None


class CommunityActionRequest(BaseModel):
    name: str
    city: str
    text: str


class CommunityCommentRequest(BaseModel):
    text: str
    user_id: int | None = None
    name: str | None = None


class CommunityLikeRequest(BaseModel):
    user_id: int | None = None


@app.post("/api/ai/explain-air-quality")
async def explain_air_quality(request: AirQualityAIRequest):
    """
    Generate an AI explanation based on the real AQI
    and pollutant data.
    """

    background_information = [
        f"Current AQI: {request.aqi}",
        f"AQI category: {request.category}",
        f"Dominant pollutant: {request.dominant_pollutant}",
        f"PM2.5: {request.pm25} µg/m³",
        f"PM10: {request.pm10} µg/m³",
        f"NO2: {request.no2} µg/m³",
        f"SO2: {request.so2} µg/m³",
        f"O3: {request.o3} µg/m³",
        f"CO: {request.co} mg/m³",
    ]

    context = EnvironmentalContext(
        issue="Air Quality",
        location=request.city,
        question=(
            f"Explain the current air quality in {request.city}. "
            f"The current AQI is {request.aqi} and the category is "
            f"{request.category}. The dominant pollutant is "
            f"{request.dominant_pollutant}. Explain what this means, "
            f"the main environmental and health implications, and "
            f"practical actions people can take."
        ),
        background_information=background_information,
        sources=[
            "Eco Conscious AQI backend using Open-Meteo Air Quality API"
        ],
    )

    try:
        result = explain_issue(context)
    except RuntimeError as error:
        # e.g. GEMINI_API_KEY missing or Gemini unavailable: return a clear
        # 503 instead of a generic 500 so the frontend can show a message.
        raise HTTPException(status_code=503, detail=str(error)) from error

    return result.model_dump()


# =========================================================
# COMMUNITY ACTIONS
# =========================================================

@app.get("/api/community/actions")
def get_community_actions(
    db: Session = Depends(get_db)
):
    try:
        actions = (
            db.query(CommunityAction)
            .order_by(CommunityAction.created_at.desc())
            .all()
        )

        result = []

        for action in actions:

            like_count = (
                db.query(CommunityLike)
                .filter(
                    CommunityLike.action_id == action.id
                )
                .count()
            )

            comment_count = (
                db.query(CommunityComment)
                .filter(
                    CommunityComment.action_id == action.id
                )
                .count()
            )

            result.append({
                "id": action.id,
                "name": action.name,
                "city": action.city,
                "text": action.text,
                "likes": like_count,
                "comments": comment_count,
                "created_at": action.created_at,
            })

        return result

    except Exception as e:
        print(
            "COMMUNITY ACTIONS ERROR:",
            repr(e)
        )
        raise


@app.post("/api/community/actions")
def create_community_action(
    request: CommunityActionRequest,
    db: Session = Depends(get_db),
    user: User | None = Depends(optional_user),
):

    action = CommunityAction(
        name=request.name,
        city=request.city,
        text=request.text,
        delete_token=secrets.token_urlsafe(24),
        user_id=user.id if user else None,
    )

    db.add(action)
    db.commit()
    db.refresh(action)

    # Signed-in users earn the weekly "Inspire someone" challenge automatically.
    if user:
        try:
            challenge_service.complete(db, db.merge(user), "share-action")
        except challenge_service.ChallengeError:
            pass

    return {
        "id": action.id,
        "name": action.name,
        "city": action.city,
        "text": action.text,
        "likes": 0,
        "comments": 0,
        "created_at": action.created_at,
        # Only the creator receives this; the browser keeps it to allow deleting.
        "delete_token": action.delete_token,
    }


# =========================================================
# LIKES
# =========================================================

@app.post("/api/community/actions/{action_id}/like")
def like_community_action(
    action_id: int,
    request: CommunityLikeRequest,
    db: Session = Depends(get_db)
):

    like = CommunityLike(
        user_id=request.user_id,
        action_id=action_id,
    )

    db.add(like)
    db.commit()

    like_count = (
        db.query(CommunityLike)
        .filter(
            CommunityLike.action_id == action_id
        )
        .count()
    )

    return {
        "action_id": action_id,
        "likes": like_count,
    }
@app.delete("/api/community/actions/{action_id}")
def delete_community_action(
    action_id: int,
    x_delete_token: str | None = Header(default=None),
    x_admin_key: str | None = Header(default=None),
    db: Session = Depends(get_db)
):
    """
    Only the browser that created a post (it holds the post's delete token)
    or an admin (ADMIN_KEY in backend/.env) may delete it.
    """
    action = (
        db.query(CommunityAction)
        .filter(CommunityAction.id == action_id)
        .first()
    )

    if not action:
        raise HTTPException(status_code=404, detail="Community post not found.")

    admin_key = os.getenv("ADMIN_KEY")
    is_owner = bool(action.delete_token) and secrets.compare_digest(
        x_delete_token or "", action.delete_token
    )
    is_admin = bool(admin_key) and secrets.compare_digest(x_admin_key or "", admin_key)
    if not (is_owner or is_admin):
        raise HTTPException(status_code=403, detail="Only the person who shared this post can delete it.")

    db.query(CommunityLike).filter(CommunityLike.action_id == action_id).delete()
    db.query(CommunityComment).filter(CommunityComment.action_id == action_id).delete()
    db.delete(action)
    db.commit()

    return {
        "message": "Community post deleted successfully.",
        "id": action_id,
    }

# =========================================================
# GET COMMENTS
# =========================================================

@app.get("/api/community/actions/{action_id}/comments")
def get_community_comments(
    action_id: int,
    db: Session = Depends(get_db)
):

    comments = (
        db.query(CommunityComment)
        .filter(
            CommunityComment.action_id == action_id
        )
        .order_by(
            CommunityComment.created_at.asc()
        )
        .all()
    )

    return [
        {
            "id": comment.id,
            "name": comment.name,
            "comment": comment.comment,

            # "text" is included so the frontend
            # can read the comment directly.
            "text": comment.comment,
        }
        for comment in comments
    ]


# =========================================================
# POST COMMENT
# =========================================================

@app.post("/api/community/actions/{action_id}/comments")
def add_community_comment(
    action_id: int,
    request: CommunityCommentRequest,
    db: Session = Depends(get_db)
):

    # Make sure the community post exists.
    action = (
        db.query(CommunityAction)
        .filter(
            CommunityAction.id == action_id
        )
        .first()
    )

    if not action:
        return {
            "error": "Community post not found."
        }

    comment = CommunityComment(
        user_id=request.user_id,
        action_id=action_id,

        # If no name is supplied, use Anonymous.
        name=request.name or "Anonymous",

        # Frontend sends this as "text".
        comment=request.text,
    )

    db.add(comment)
    db.commit()
    db.refresh(comment)

    return {
        "id": comment.id,
        "name": comment.name,
        "comment": comment.comment,
        "text": comment.comment,
    }


# =========================================================
# LOCATION SEARCH + ECO REPORT
# =========================================================

@app.get("/api/location/search")
async def location_search(q: str = Query(..., min_length=1, max_length=120)):
    """Pincode, 'lat, lon' or a place name -> matching locations."""
    try:
        return {"results": await search_locations(q)}
    except LocationError as error:
        raise HTTPException(status_code=404, detail=str(error)) from error


@app.get("/api/location/reverse")
def location_reverse(
    lat: float = Query(..., ge=-90, le=90),
    lon: float = Query(..., ge=-180, le=180),
):
    """Coordinates -> nearest pincode / city label."""
    return describe_point(lat, lon)


@app.get("/api/report")
async def eco_report(
    q: str | None = Query(None, max_length=120),
    lat: float | None = Query(None, ge=-90, le=90),
    lon: float | None = Query(None, ge=-180, le=180),
    office: str | None = Query(None, max_length=120),
):
    """
    Full Eco Report Card: /api/report?q=500032, /api/report?q=17.38,78.48,
    /api/report?q=Hyderabad or /api/report?lat=17.38&lon=78.48
    """
    try:
        location = await resolve_location(q, lat, lon, office)
    except LocationError as error:
        raise HTTPException(status_code=404, detail=str(error)) from error
    return await build_report(location)


# =========================================================
# HEAT ISLAND MODEL (ML)
# =========================================================

@app.get("/api/heat/model")
def heat_model_info():
    """Model accuracy, feature importance and slider ranges."""
    return model_summary()


@app.get("/api/heat/predict")
def heat_predict(
    lat: float = Query(..., ge=-90, le=90),
    lon: float = Query(..., ge=-180, le=180),
    built_up: float | None = Query(None, ge=0, le=100),
    ndvi: float | None = Query(None, ge=-0.2, le=1),
):
    """Predicted urban heat island for a point, optionally with a what-if scenario."""
    return heat_for_location(lat, lon, built_up=built_up, ndvi=ndvi)


# =========================================================
# AI ASSISTANT (chat button)
# =========================================================

@app.get("/api/ai/providers")
async def ai_providers():
    """Which AI providers are configured / running right now."""
    providers = await provider_statuses()
    default = os.getenv("AI_PROVIDER") or "auto"
    return {"default": default, "providers": providers}


@app.post("/api/ai/chat")
async def ai_chat(request: ChatRequest):
    return await assistant_chat(request)
