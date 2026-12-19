"""Build cross-module assessment history for the dashboard and history page."""

from __future__ import annotations

from sqlalchemy.orm import Session

from ..models import (
    ClimateAssessment,
    CropRecommendation,
    Land,
    SoilAssessment,
    SuitabilityAssessment,
    WaterAssessment,
)


def build_history(db: Session, lands: list[Land], limit: int | None = 50) -> list[dict]:
    land_map = {land.id: land.land_name for land in lands}
    if not land_map:
        return []

    items: list[dict] = []

    soils = (
        db.query(SoilAssessment)
        .filter(SoilAssessment.land_id.in_(land_map.keys()))
        .order_by(SoilAssessment.created_at.desc())
        .limit(limit or 1000)
        .all()
    )
    for a in soils:
        result = a.result_json or {}
        items.append(
            {
                "id": a.id,
                "land_id": a.land_id,
                "land_name": land_map.get(a.land_id, ""),
                "type": "soil",
                "title_en": "Soil analysis",
                "title_ta": "மண் பகுப்பாய்வு",
                "summary_en": f"Fertility {a.fertility_score}/100; pH {a.ph}; {result.get('condition', {}).get('en', a.fertility_class)}",
                "summary_ta": f"மண் வளம் {a.fertility_score}/100; pH {a.ph}; {result.get('condition', {}).get('ta', a.fertility_class)}",
                "created_at": a.created_at,
                "raw": result,
            }
        )

    climates = (
        db.query(ClimateAssessment)
        .filter(ClimateAssessment.land_id.in_(land_map.keys()))
        .order_by(ClimateAssessment.created_at.desc())
        .limit(limit or 1000)
        .all()
    )
    for a in climates:
        result = a.result_json or {}
        status_label = (result.get("status_label") or {}).get(result.get("status"), {})
        items.append(
            {
                "id": a.id,
                "land_id": a.land_id,
                "land_name": land_map.get(a.land_id, ""),
                "type": "climate",
                "title_en": "Climate analysis",
                "title_ta": "காலநிலை பகுப்பாய்வு",
                "summary_en": f"{a.temperature}°C, {a.humidity}% humidity, {a.rainfall} mm rainfall; {status_label.get('en', 'Manual entry')}",
                "summary_ta": f"{a.temperature}°C, {a.humidity}% ஈரப்பதம், {a.rainfall} mm மழை; {status_label.get('ta', 'கைமுறை')}",
                "created_at": a.created_at,
                "raw": result,
            }
        )

    waters = (
        db.query(WaterAssessment)
        .filter(WaterAssessment.land_id.in_(land_map.keys()))
        .order_by(WaterAssessment.created_at.desc())
        .limit(limit or 1000)
        .all()
    )
    for a in waters:
        result = a.result_json or {}
        risk_label = result.get("risk_label") or {}
        items.append(
            {
                "id": a.id,
                "land_id": a.land_id,
                "land_name": land_map.get(a.land_id, ""),
                "type": "water",
                "title_en": "Water resource assessment",
                "title_ta": "நீர் வள மதிப்பீடு",
                "summary_en": f"Water score {a.score}/100; {risk_label.get('en') or a.risk_level}",
                "summary_ta": f"நீர் மதிப்பெண் {a.score}/100; {risk_label.get('ta') or a.risk_level}",
                "created_at": a.created_at,
                "raw": a.result_json or {},
            }
        )

    recs = (
        db.query(CropRecommendation)
        .filter(CropRecommendation.land_id.in_(land_map.keys()))
        .order_by(CropRecommendation.created_at.desc())
        .limit(limit or 1000)
        .all()
    )
    for a in recs:
        top = (a.recommended_crops or {}).get("crops") or []
        names_en = ", ".join(c.get("name_en", "") for c in top[:2])
        names_ta = ", ".join(c.get("name_ta", "") for c in top[:2])
        items.append(
            {
                "id": a.id,
                "land_id": a.land_id,
                "land_name": land_map.get(a.land_id, ""),
                "type": "crops",
                "title_en": "AI crop recommendation",
                "title_ta": "AI பயிர் பரிந்துரை",
                "summary_en": f"Top crops: {names_en or '—'}",
                "summary_ta": f"முதன்மை பயிர்கள்: {names_ta or '—'}",
                "created_at": a.created_at,
                "raw": a.recommended_crops or {},
            }
        )

    suits = (
        db.query(SuitabilityAssessment)
        .filter(SuitabilityAssessment.land_id.in_(land_map.keys()))
        .order_by(SuitabilityAssessment.created_at.desc())
        .limit(limit or 1000)
        .all()
    )
    for a in suits:
        result = a.result_json or {}
        label = result.get("crop") or {}
        cat_label = result.get("category_label") or {}
        items.append(
            {
                "id": a.id,
                "land_id": a.land_id,
                "land_name": land_map.get(a.land_id, ""),
                "type": "suitability",
                "title_en": "Land suitability assessment",
                "title_ta": "நிலத் தகுதி மதிப்பீடு",
                "summary_en": f"{label.get('en', a.crop_name)}: {a.overall_score}/100 ({cat_label.get('en') or a.category})",
                "summary_ta": f"{label.get('ta', a.crop_name)}: {a.overall_score}/100 ({cat_label.get('ta') or a.category})",
                "created_at": a.created_at,
                "raw": a.result_json or {},
            }
        )

    items.sort(key=lambda item: item["created_at"], reverse=True)
    if limit:
        items = items[:limit]
    return items
