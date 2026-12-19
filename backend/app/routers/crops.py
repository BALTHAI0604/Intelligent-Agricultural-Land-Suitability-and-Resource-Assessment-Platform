"""Crop catalogue and real Random Forest prediction APIs."""

from __future__ import annotations

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from ..database import get_db
from ..errors import api_error
from ..models import ClimateAssessment, CropRecommendation, SoilAssessment, User
from ..schemas import CropRecommendationCreate, CropRecommendationOut
from ..security import get_current_user
from ..services.crops import CROP_CATALOG, ML_CROPS, NOT_IN_MODEL, crop_info
from ..services.ml import ModelUnavailable, model_info, predict_top3
from .lands import get_owned_land

router = APIRouter(tags=["AI Crop Recommendation"])


@router.get("/crops/catalog")
def crop_catalog() -> dict:
    supported = [
        {
            "key": key,
            "name_en": CROP_CATALOG[key]["en"],
            "name_ta": CROP_CATALOG[key]["ta"],
            "description_en": CROP_CATALOG[key]["description_en"],
            "description_ta": CROP_CATALOG[key]["description_ta"],
            "season_en": CROP_CATALOG[key]["season_en"],
            "season_ta": CROP_CATALOG[key]["season_ta"],
            "water_en": CROP_CATALOG[key]["water_en"],
            "water_ta": CROP_CATALOG[key]["water_ta"],
            "in_model": True,
        }
        for key in ML_CROPS
        if key in CROP_CATALOG
    ]
    unsupported = [
        {
            "key": key,
            "name_en": info["en"],
            "name_ta": info["ta"],
            "reason_en": info["reason_en"],
            "reason_ta": info["reason_ta"],
            "in_model": False,
        }
        for key, info in NOT_IN_MODEL.items()
    ]
    return {"supported": supported, "not_in_model": unsupported, "total_supported": len(supported)}


@router.get("/model-info")
def get_model_info() -> dict:
    try:
        return model_info()
    except ModelUnavailable as exc:
        raise api_error(status.HTTP_503_SERVICE_UNAVAILABLE, "MODEL_UNAVAILABLE", str(exc)) from exc


@router.get("/lands/{land_id}/crop-recommendations", response_model=list[CropRecommendationOut])
def list_recommendations(
    land_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[CropRecommendation]:
    get_owned_land(land_id, current_user.id, db)
    return (
        db.query(CropRecommendation)
        .filter(CropRecommendation.land_id == land_id)
        .order_by(CropRecommendation.created_at.desc())
        .all()
    )


@router.post(
    "/lands/{land_id}/crop-recommendations",
    response_model=CropRecommendationOut,
    status_code=status.HTTP_201_CREATED,
)
def create_recommendation(
    land_id: int,
    payload: CropRecommendationCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> CropRecommendation:
    get_owned_land(land_id, current_user.id, db)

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

    features = {
        "N": payload.nitrogen if payload.nitrogen is not None else (soil.nitrogen if soil else None),
        "P": payload.phosphorus if payload.phosphorus is not None else (soil.phosphorus if soil else None),
        "K": payload.potassium if payload.potassium is not None else (soil.potassium if soil else None),
        "temperature": payload.temperature if payload.temperature is not None else (climate.temperature if climate else None),
        "humidity": payload.humidity if payload.humidity is not None else (climate.humidity if climate else None),
        "ph": payload.ph if payload.ph is not None else (soil.ph if soil else None),
        "rainfall": payload.rainfall if payload.rainfall is not None else (climate.rainfall if climate else None),
    }
    missing = [name for name, value in features.items() if value is None]
    if missing:
        raise api_error(
            status.HTTP_400_BAD_REQUEST,
            "MISSING_FEATURES",
            "Soil and climate values are required before a prediction can be made.",
            {"missing_features": missing},
        )

    try:
        result = predict_top3(features)
    except ModelUnavailable as exc:
        raise api_error(status.HTTP_503_SERVICE_UNAVAILABLE, "MODEL_UNAVAILABLE", str(exc)) from exc
    except ValueError as exc:
        raise api_error(status.HTTP_400_BAD_REQUEST, "INVALID_FEATURES", str(exc)) from exc

    recommendation = CropRecommendation(
        land_id=land_id,
        nitrogen=float(features["N"]),
        phosphorus=float(features["P"]),
        potassium=float(features["K"]),
        temperature=float(features["temperature"]),
        humidity=float(features["humidity"]),
        ph=float(features["ph"]),
        rainfall=float(features["rainfall"]),
        recommended_crops=result,
        model_name=result["model_name"],
        model_accuracy=result["model_accuracy"],
        note=result["note_en"],
    )
    db.add(recommendation)
    db.commit()
    db.refresh(recommendation)
    return recommendation
