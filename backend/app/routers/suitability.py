"""Rule-based land suitability APIs."""

from __future__ import annotations

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from ..database import get_db
from ..errors import api_error
from ..models import (
    ClimateAssessment,
    CropRecommendation,
    SoilAssessment,
    SuitabilityAssessment,
    User,
    WaterAssessment,
)
from ..schemas import SuitabilityCreate, SuitabilityOut
from ..security import get_current_user
from ..services.ml import ModelUnavailable, model_metadata
from ..services.suitability import assess_suitability
from .lands import get_owned_land

router = APIRouter(tags=["Land Suitability"])


@router.get("/lands/{land_id}/suitability-assessments", response_model=list[SuitabilityOut])
def list_suitability(
    land_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[SuitabilityAssessment]:
    get_owned_land(land_id, current_user.id, db)
    return (
        db.query(SuitabilityAssessment)
        .filter(SuitabilityAssessment.land_id == land_id)
        .order_by(SuitabilityAssessment.created_at.desc())
        .all()
    )


@router.post(
    "/lands/{land_id}/suitability-assessments",
    response_model=SuitabilityOut,
    status_code=status.HTTP_201_CREATED,
)
def create_suitability(
    land_id: int,
    payload: SuitabilityCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> SuitabilityAssessment:
    land = get_owned_land(land_id, current_user.id, db)

    soil = (
        db.query(SoilAssessment)
        .filter(SoilAssessment.land_id == land_id)
        .order_by(SoilAssessment.created_at.desc())
        .first()
    )
    climate = (
        db.query(ClimateAssessment)
        .filter(ClimateAssessment.land_id == land_id)
        .order_by(ClimateAssessment.created_at.desc())
        .first()
    )
    water = (
        db.query(WaterAssessment)
        .filter(WaterAssessment.land_id == land_id)
        .order_by(WaterAssessment.created_at.desc())
        .first()
    )

    if soil is None or climate is None:
        raise api_error(
            status.HTTP_400_BAD_REQUEST,
            "MISSING_ASSESSMENT",
            "Add a soil analysis and a climate analysis for this land first.",
        )

    crop_name = payload.crop_name
    if not crop_name:
        latest_rec = (
            db.query(CropRecommendation)
            .filter(CropRecommendation.land_id == land_id)
            .order_by(CropRecommendation.created_at.desc())
            .first()
        )
        if latest_rec and latest_rec.recommended_crops.get("crops"):
            crop_name = latest_rec.recommended_crops["crops"][0]["crop"]

    if not crop_name:
        raise api_error(
            status.HTTP_400_BAD_REQUEST,
            "NO_CROP_SELECTED",
            "Choose a crop or generate a crop recommendation first.",
        )

    try:
        metadata = model_metadata()
    except ModelUnavailable as exc:
        raise api_error(status.HTTP_503_SERVICE_UNAVAILABLE, "MODEL_UNAVAILABLE", str(exc)) from exc

    try:
        result = assess_suitability(
            crop_key=crop_name,
            soil={
                "nitrogen": soil.nitrogen,
                "phosphorus": soil.phosphorus,
                "potassium": soil.potassium,
                "ph": soil.ph,
                "fertility_score": soil.fertility_score,
            },
            climate={
                "temperature": climate.temperature,
                "humidity": climate.humidity,
                "rainfall": climate.rainfall,
            },
            water={"score": water.score, "risk_level": water.risk_level} if water else None,
            land={
                "land_slope": land.land_slope,
                "irrigation_source": land.irrigation_source,
            },
            crop_profiles=metadata["crop_profiles"],
        )
    except (ValueError, KeyError) as exc:
        raise api_error(status.HTTP_400_BAD_REQUEST, "UNSUPPORTED_CROP", str(exc)) from exc

    assessment = SuitabilityAssessment(
        land_id=land_id,
        crop_name=str(result["result_json"]["crop"]["key"]),
        overall_score=result["overall_score"],
        category=result["category"],
        soil_score=result["soil_score"],
        climate_score=result["climate_score"],
        water_score=result["water_score"],
        limitations={"items": result["limitations"]},
        improvements={"items": result["improvements"]},
        result_json=result["result_json"]
        | {
            "category_label": result["category_label"],
            "water_source": result["water_source"],
            "low_water_note": result["low_water_note"],
        },
    )
    db.add(assessment)
    db.commit()
    db.refresh(assessment)
    return assessment
