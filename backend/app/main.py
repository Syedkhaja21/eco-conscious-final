from fastapi import FastAPI, Depends, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from pydantic import BaseModel

from app.database import SessionLocal, engine, Base
from app.models import (
    EnvironmentalIssue,
    IssueLocation,
    Source,
    CommunityAction,
    CommunityLike,
    CommunityComment,
)

Base.metadata.create_all(bind=engine)

from app.services.aqi_service import get_aqi, geocode_city
from app.ai.context import EnvironmentalContext
from app.ai.gemini_service import explain_issue


app = FastAPI(
    title="Eco Conscious Backend",
    description="Backend API for Eco Conscious",
    version="1.0.0",
)


app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "https://earth-aware.vercel.app",
        "http://localhost:5173",
        "http://localhost:8080",
        "http://127.0.0.1:5173",
        "http://127.0.0.1:8080",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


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
    db: Session = Depends(get_db)
):

    action = CommunityAction(
        name=request.name,
        city=request.city,
        text=request.text,
    )

    db.add(action)
    db.commit()
    db.refresh(action)

    return {
        "id": action.id,
        "name": action.name,
        "city": action.city,
        "text": action.text,
        "likes": 0,
        "comments": 0,
        "created_at": action.created_at,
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
    db: Session = Depends(get_db)
):
    action = (
        db.query(CommunityAction)
        .filter(CommunityAction.id == action_id)
        .first()
    )

    if not action:
        return {"error": "Community post not found."}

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