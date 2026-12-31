"""Expandable bilingual plant catalogue and hybrid AI plant recommendation APIs."""

from __future__ import annotations

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy import func, or_
from sqlalchemy.orm import Session

from ..database import get_db
from ..errors import api_error, not_found
from ..models import CropRecommendation, Plant, User
from ..schemas import CropRecommendationCreate
from ..security import get_current_user
from ..services.ml import ModelUnavailable, model_info, model_metadata, predict_probabilities
from ..services.plant_catalog import (
    CATEGORY_LABELS,
    CATEGORY_ORDER,
    SEASON_LABELS,
    category_label,
    to_catalog_entry,
)
from ..services.plant_context import build_land_context
from ..services.plant_recommendation import assess_plant, recommend_plants
from .lands import get_owned_land

router = APIRouter(tags=["AI Plant Recommendation"])


def _catalog_stats(db: Session) -> dict:
    total = int(db.query(func.count(Plant.id)).scalar() or 0)
    ml = int(db.query(func.count(Plant.id)).filter(Plant.ml_supported.is_(True)).scalar() or 0)
    return {
        "total_plants": total,
        "ml_supported_plants": ml,
        "rule_based_plants": total - ml,
    }


@router.get("/plants/categories")
def plant_categories(db: Session = Depends(get_db)) -> dict:
    counts = dict(
        db.query(Plant.category, func.count(Plant.id)).group_by(Plant.category).all()
    )
    items = [
        {
            "key": key,
            "en": CATEGORY_LABELS[key]["en"],
            "ta": CATEGORY_LABELS[key]["ta"],
            "count": int(counts.get(key, 0)),
        }
        for key in CATEGORY_ORDER
        if counts.get(key, 0)
    ]
    return {"categories": items, **_catalog_stats(db)}


@router.get("/plants")
def list_plants(
    search: str | None = Query(default=None, max_length=120),
    category: str | None = Query(default=None, max_length=50),
    ml_supported: bool | None = Query(default=None),
    limit: int = Query(default=100, ge=1, le=300),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
) -> dict:
    query = db.query(Plant)
    if category and category != "all":
        query = query.filter(Plant.category == category)
    if ml_supported is not None:
        query = query.filter(Plant.ml_supported.is_(ml_supported))
    if search and search.strip():
        term = f"%{search.strip()}%"
        query = query.filter(
            or_(
                Plant.name_en.ilike(term),
                Plant.name_ta.ilike(term),
                Plant.scientific_name.ilike(term),
                Plant.category.ilike(term),
            )
        )
    total = query.count()
    rows = query.order_by(Plant.category, Plant.name_en).offset(offset).limit(limit).all()
    return {
        "items": [to_catalog_entry(plant) for plant in rows],
        "total": total,
        "limit": limit,
        "offset": offset,
        "categories": plant_categories(db)["categories"],
        **_catalog_stats(db),
    }


@router.get("/plants/{plant_key}")
def get_plant(plant_key: str, db: Session = Depends(get_db)) -> dict:
    plant = db.query(Plant).filter(Plant.plant_key == plant_key).first()
    if plant is None:
        raise not_found("Plant")
    entry = to_catalog_entry(plant)
    entry["season_labels"] = SEASON_LABELS
    return entry


@router.post("/lands/{land_id}/plant-recommendations", status_code=status.HTTP_201_CREATED)
def create_plant_recommendation(
    land_id: int,
    payload: CropRecommendationCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    """Hybrid screening: up to 10 genuinely suitable plants for a registered land."""
    land = get_owned_land(land_id, current_user.id, db)
    context = build_land_context(db, land, payload.model_dump(exclude_none=True))
    plants = db.query(Plant).order_by(Plant.category, Plant.name_en).all()
    result = recommend_plants(plants, context, top_n=10)

    # Keep the legacy `crops` shape for existing dashboard, history and PDF report code.
    legacy_crops = [
        {
            "rank": index,
            "crop": item["plant_key"],
            "name_en": item["name_en"],
            "name_ta": item["name_ta"],
            "score": round(item["rank_score"] / 100.0, 4),
            "score_percent": item["rank_score"],
            "suitability_score": item["suitability_score"],
            "description_en": item["description_en"],
            "description_ta": item["description_ta"],
            "season_en": item["season_en"],
            "season_ta": item["season_ta"],
            "water_en": item["water_en"],
            "water_ta": item["water_ta"],
            "method": item["method"],
            "method_label_en": item["method_label_en"],
            "method_label_ta": item["method_label_ta"],
            "ml_supported": item["ml_supported"],
            "ml_probability_percent": item["ml_probability_percent"],
        }
        for index, item in enumerate(result["plants"], start=1)
    ]
    stored = {
        "crops": legacy_crops,
        "plants": result["plants"],
        "method_en": result["method_en"],
        "method_ta": result["method_ta"],
        "disclaimer_en": result["disclaimer_en"],
        "disclaimer_ta": result["disclaimer_ta"],
        "total_catalog_plants": result["total_catalog_plants"],
        "total_suitable_plants": result["total_suitable_plants"],
        "ml_supported_catalog_plants": result["ml_supported_catalog_plants"],
        "rule_based_catalog_plants": result["rule_based_catalog_plants"],
        "ml_selected": result["ml_selected"],
        "rule_selected": result["rule_selected"],
        "model_available": result["model_available"],
        "rainfall_period_note": result["rainfall_period_note"],
        "note_en": result["disclaimer_en"],
        "note_ta": result["disclaimer_ta"],
    }

    features = context["features"]
    recommendation = CropRecommendation(
        land_id=land.id,
        nitrogen=features["N"],
        phosphorus=features["P"],
        potassium=features["K"],
        temperature=features["temperature"],
        humidity=features["humidity"],
        ph=features["ph"],
        rainfall=features["rainfall"],
        recommended_crops=stored,
        model_name="Hybrid (RandomForest + agronomic rules)",
        model_accuracy=None,
        note=result["disclaimer_en"],
    )
    db.add(recommendation)
    db.commit()
    db.refresh(recommendation)
    return {"id": recommendation.id, "land_id": land.id, "created_at": recommendation.created_at, **stored}


@router.post("/lands/{land_id}/plants/{plant_key}/suitability")
def check_plant_suitability(
    land_id: int,
    plant_key: str,
    payload: CropRecommendationCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    """Assess one specific catalog plant against a registered land's real records."""
    land = get_owned_land(land_id, current_user.id, db)
    plant = db.query(Plant).filter(Plant.plant_key == plant_key).first()
    if plant is None:
        raise not_found("Plant")
    context = build_land_context(db, land, payload.model_dump(exclude_none=True))
    try:
        probabilities = predict_probabilities(context["features"]) if plant.ml_supported else {}
        crop_profiles = model_metadata().get("crop_profiles", {})
    except (ModelUnavailable, ValueError):
        probabilities = {}
        crop_profiles = {}
    return assess_plant(plant, context, probabilities, crop_profiles)


@router.get("/plant-system-info")
def plant_system_info() -> dict:
    """Counts and provenance for the hybrid plant recommendation system."""
    try:
        info = model_info()
        ml_info = {
            "available": True,
            "model_name": info["model_name"],
            "classes": info["class_count"],
            "accuracy": info["metrics"]["accuracy"],
            "dataset": info["dataset"],
        }
    except ModelUnavailable:
        ml_info = {"available": False, "model_name": None, "classes": 0, "accuracy": None}
    return {
        "ml": ml_info,
        "method_en": "Hybrid: Random Forest (22 trained crops) + documented agronomic suitability rules for the full plant catalog.",
        "method_ta": "கலப்பு முறை: Random Forest (22 பயிற்சி பயிர்கள்) + முழு தாவரப் பட்டியலுக்கான ஆவணப்படுத்தப்பட்ட விவசாயத் தகுதி விதிகள்.",
    }
