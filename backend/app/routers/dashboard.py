"""Farmer dashboard built from real, user-specific records."""

from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy import func
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import (
    ClimateAssessment,
    CropRecommendation,
    Land,
    SoilAssessment,
    SuitabilityAssessment,
    User,
    WaterAssessment,
)
from ..schemas import DashboardOut
from ..security import get_current_user
from ..services.climate import WeatherUnavailable, fetch_weather
from ..services.guidance import get_guidance
from ..services.summary import build_history

router = APIRouter(tags=["Dashboard"])


@router.get("/dashboard", response_model=DashboardOut)
def dashboard(
    current_user: User = Depends(get_current_user), db: Session = Depends(get_db)
) -> DashboardOut:
    lands = db.query(Land).filter(Land.user_id == current_user.id).order_by(Land.created_at.desc()).all()
    land_ids = [land.id for land in lands]
    land_map = {land.id: land.land_name for land in lands}

    counts = 0
    if land_ids:
        for model in (SoilAssessment, ClimateAssessment, WaterAssessment, CropRecommendation, SuitabilityAssessment):
            counts += int(db.query(func.count(model.id)).filter(model.land_id.in_(land_ids)).scalar() or 0)

    soil = None
    water = None
    suitability = None
    recommendations: list[dict] = []

    if land_ids:
        soil_row = (
            db.query(SoilAssessment)
            .filter(SoilAssessment.land_id.in_(land_ids))
            .order_by(SoilAssessment.created_at.desc())
            .first()
        )
        if soil_row:
            result = soil_row.result_json or {}
            soil = {
                "land_id": soil_row.land_id,
                "land_name": land_map.get(soil_row.land_id, ""),
                "fertility_score": soil_row.fertility_score,
                "fertility_class": soil_row.fertility_class,
                "condition": result.get("condition"),
                "ph": soil_row.ph,
                "nutrients": result.get("nutrients"),
                "created_at": soil_row.created_at,
            }

        water_row = (
            db.query(WaterAssessment)
            .filter(WaterAssessment.land_id.in_(land_ids))
            .order_by(WaterAssessment.created_at.desc())
            .first()
        )
        if water_row:
            result = water_row.result_json or {}
            water = {
                "land_id": water_row.land_id,
                "land_name": land_map.get(water_row.land_id, ""),
                "score": water_row.score,
                "risk_level": water_row.risk_level,
                "risk_label": result.get("risk_label"),
                "availability": result.get("availability_label"),
                "created_at": water_row.created_at,
            }

        suit_row = (
            db.query(SuitabilityAssessment)
            .filter(SuitabilityAssessment.land_id.in_(land_ids))
            .order_by(SuitabilityAssessment.created_at.desc())
            .first()
        )
        if suit_row:
            result = suit_row.result_json or {}
            suitability = {
                "land_id": suit_row.land_id,
                "land_name": land_map.get(suit_row.land_id, ""),
                "crop_name": suit_row.crop_name,
                "crop_label": result.get("crop"),
                "overall_score": suit_row.overall_score,
                "category": suit_row.category,
                "category_label": result.get("category_label"),
                "created_at": suit_row.created_at,
            }

        rec_rows = (
            db.query(CropRecommendation)
            .filter(CropRecommendation.land_id.in_(land_ids))
            .order_by(CropRecommendation.created_at.desc())
            .limit(3)
            .all()
        )
        for rec in rec_rows:
            for crop in (rec.recommended_crops or {}).get("crops", [])[:3]:
                recommendations.append(
                    {
                        "land_id": rec.land_id,
                        "land_name": land_map.get(rec.land_id, ""),
                        "crop": crop.get("crop"),
                        "name_en": crop.get("name_en"),
                        "name_ta": crop.get("name_ta"),
                        "score_percent": crop.get("score_percent"),
                        "created_at": rec.created_at,
                    }
                )

    history = build_history(db, lands, limit=8)

    weather = None
    weather_error = None
    if lands:
        try:
            weather = fetch_weather(lands[0].latitude, lands[0].longitude)
        except WeatherUnavailable as exc:
            weather_error = exc.messages

    suggestions: list[dict] = []
    if not lands:
        suggestions = [
            {
                "en": "Add your first land to start soil, climate, water and crop assessments.",
                "ta": "மண், காலநிலை, நீர் மற்றும் பயிர் மதிப்பீடுகளைத் தொடங்க முதலில் உங்கள் நிலத்தைச் சேர்க்கவும்.",
            },
            {
                "en": "Keep your latest soil test card ready when entering soil values.",
                "ta": "மண் மதிப்புகளை உள்ளிடும்போது சமீபத்திய மண் பரிசோதனை அட்டையைத் தயாராக வைத்திருங்கள்.",
            },
        ]
    elif suitability and (suitability.get("category") in ("S3", "N")):
        suggestions = [
            {
                "en": "The latest suitability result has limiting factors. Review the recommended improvements before investing in that crop.",
                "ta": "சமீபத்திய தகுதி முடிவில் தடையான காரணிகள் உள்ளன. அந்தப் பயிரில் முதலீடு செய்வதற்கு முன் பரிந்துரைக்கப்பட்ட மேம்பாடுகளைப் பாருங்கள்.",
            }
        ]
    elif soil and soil.get("fertility_class") == "low":
        suggestions = [
            {
                "en": "Soil fertility is low. Add compost and follow your soil-test fertiliser advice; re-test after the season.",
                "ta": "மண் வளம் குறைவாக உள்ளது. கம்போஸ்ட் சேர்த்து மண் பரிசோதனை உர ஆலோசனையைப் பின்பற்றுங்கள்; பட்டத்திற்குப் பின் மீண்டும் பரிசோதிக்கவும்.",
            }
        ]
    else:
        guidance = get_guidance()
        suggestions = [
            {"en": item["body_en"], "ta": item["body_ta"]}
            for item in guidance["items"][:2]
        ]

    return DashboardOut(
        total_lands=len(lands),
        completed_assessments=counts,
        latest_soil=soil,
        latest_water=water,
        latest_suitability=suitability,
        recommended_crops=recommendations,
        recent_assessments=history,
        lands=[
            {
                "id": land.id,
                "land_name": land.land_name,
                "village": land.village,
                "district": land.district,
                "land_area": land.land_area,
                "area_unit": land.area_unit,
                "soil_type": land.soil_type,
                "latitude": land.latitude,
                "longitude": land.longitude,
            }
            for land in lands
        ],
        weather=weather,  # type: ignore[arg-type]
        weather_error=weather_error,
        suggestions=suggestions,
    )
