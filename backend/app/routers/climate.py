"""Climate analysis and live weather proxy."""

from __future__ import annotations

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from ..database import get_db
from ..errors import api_error
from ..models import ClimateAssessment, User
from ..schemas import ClimateAssessmentCreate, ClimateAssessmentOut, WeatherOut
from ..security import get_current_user
from ..services.climate import WeatherUnavailable, assess_climate, fetch_weather
from .lands import get_owned_land

router = APIRouter(tags=["Climate Analysis"])


@router.get("/weather", response_model=WeatherOut)
def weather(
    latitude: float = Query(ge=-90, le=90),
    longitude: float = Query(ge=-180, le=180),
    _: User = Depends(get_current_user),
) -> WeatherOut:
    try:
        data = fetch_weather(latitude, longitude)
    except WeatherUnavailable as exc:
        raise api_error(
            status.HTTP_503_SERVICE_UNAVAILABLE,
            "WEATHER_UNAVAILABLE",
            str(exc),
        ) from exc
    return WeatherOut(**data)


@router.get("/lands/{land_id}/climate-assessments", response_model=list[ClimateAssessmentOut])
def list_climate_assessments(
    land_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[ClimateAssessment]:
    get_owned_land(land_id, current_user.id, db)
    return (
        db.query(ClimateAssessment)
        .filter(ClimateAssessment.land_id == land_id)
        .order_by(ClimateAssessment.created_at.desc())
        .all()
    )


@router.post(
    "/lands/{land_id}/climate-assessments",
    response_model=ClimateAssessmentOut,
    status_code=status.HTTP_201_CREATED,
)
def create_climate_assessment(
    land_id: int,
    payload: ClimateAssessmentCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ClimateAssessment:
    get_owned_land(land_id, current_user.id, db)
    result = assess_climate(
        temperature=payload.temperature,
        humidity=payload.humidity,
        rainfall=payload.rainfall,
        season=payload.season,
        source=payload.weather_source,
        fetched_at=payload.fetched_at,
    )
    assessment = ClimateAssessment(
        land_id=land_id,
        temperature=payload.temperature,
        humidity=payload.humidity,
        rainfall=payload.rainfall,
        season=payload.season,
        weather_source=payload.weather_source,
        is_manual=payload.is_manual,
        fetched_at=payload.fetched_at,
        result_json=result,
    )
    db.add(assessment)
    db.commit()
    db.refresh(assessment)
    return assessment
