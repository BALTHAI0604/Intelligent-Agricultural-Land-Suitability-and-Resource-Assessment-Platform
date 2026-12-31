"""Bilingual PDF report creation and download."""

from __future__ import annotations

from datetime import datetime, timezone

from fastapi import APIRouter, Depends, Response, status
from sqlalchemy.orm import Session

from ..database import get_db
from ..errors import api_error, not_found
from ..models import (
    ClimateAssessment,
    CropRecommendation,
    Land,
    Report,
    SoilAssessment,
    SuitabilityAssessment,
    User,
    WaterAssessment,
)
from ..schemas import ReportCreate, ReportOut
from ..security import get_current_user
from ..services.ml import ModelUnavailable, model_metadata, predict_top3
from ..services.pdf import PdfUnavailable, build_report_html, render_pdf
from ..services.suitability import assess_suitability
from .lands import get_owned_land

router = APIRouter(tags=["Reports"])


def _ensure_assessment_chain(db: Session, land: Land) -> tuple[CropRecommendation, SuitabilityAssessment, dict]:
    """Make sure the report has a real ML result and suitability result."""
    soil = (
        db.query(SoilAssessment)
        .filter(SoilAssessment.land_id == land.id)
        .order_by(SoilAssessment.created_at.desc())
        .first()
    )
    climate = (
        db.query(ClimateAssessment)
        .filter(ClimateAssessment.land_id == land.id)
        .order_by(ClimateAssessment.created_at.desc())
        .first()
    )
    if soil is None or climate is None:
        raise api_error(
            status.HTTP_400_BAD_REQUEST,
            "MISSING_ASSESSMENT",
            "Complete a soil analysis and a climate analysis for this land before creating a report.",
        )
    water = (
        db.query(WaterAssessment)
        .filter(WaterAssessment.land_id == land.id)
        .order_by(WaterAssessment.created_at.desc())
        .first()
    )

    recommendation = (
        db.query(CropRecommendation)
        .filter(CropRecommendation.land_id == land.id)
        .order_by(CropRecommendation.created_at.desc())
        .first()
    )
    if recommendation is None:
        try:
            result = predict_top3(
                {
                    "N": soil.nitrogen,
                    "P": soil.phosphorus,
                    "K": soil.potassium,
                    "temperature": climate.temperature,
                    "humidity": climate.humidity,
                    "ph": soil.ph,
                    "rainfall": climate.rainfall,
                }
            )
        except ModelUnavailable as exc:
            raise api_error(status.HTTP_503_SERVICE_UNAVAILABLE, "MODEL_UNAVAILABLE", str(exc)) from exc
        recommendation = CropRecommendation(
            land_id=land.id,
            nitrogen=soil.nitrogen,
            phosphorus=soil.phosphorus,
            potassium=soil.potassium,
            temperature=climate.temperature,
            humidity=climate.humidity,
            ph=soil.ph,
            rainfall=climate.rainfall,
            recommended_crops=result,
            model_name=result["model_name"],
            model_accuracy=result["model_accuracy"],
            note=result["note_en"],
        )
        db.add(recommendation)
        db.commit()
        db.refresh(recommendation)

    suitability = (
        db.query(SuitabilityAssessment)
        .filter(SuitabilityAssessment.land_id == land.id)
        .order_by(SuitabilityAssessment.created_at.desc())
        .first()
    )
    if suitability is None:
        try:
            metadata = model_metadata()
        except ModelUnavailable as exc:
            raise api_error(status.HTTP_503_SERVICE_UNAVAILABLE, "MODEL_UNAVAILABLE", str(exc)) from exc
        crop_entries = (recommendation.recommended_crops or {}).get("crops") or []
        top_crop = next(
            (entry.get("crop") for entry in crop_entries if entry.get("crop") in metadata["crop_profiles"]),
            None,
        )
        if not top_crop:
            # Hybrid/legacy payload without an ML-trained crop: use the model's
            # top class only for the separate suitability assessment chain.
            features = {
                "N": soil.nitrogen, "P": soil.phosphorus, "K": soil.potassium,
                "temperature": climate.temperature, "humidity": climate.humidity,
                "ph": soil.ph, "rainfall": climate.rainfall,
            }
            top_crop = predict_top3(features)["crops"][0]["crop"]
        computed = assess_suitability(
            crop_key=str(top_crop),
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
            land={"land_slope": land.land_slope, "irrigation_source": land.irrigation_source},
            crop_profiles=metadata["crop_profiles"],
        )
        suitability = SuitabilityAssessment(
            land_id=land.id,
            crop_name=str(computed["result_json"]["crop"]["key"]),
            overall_score=computed["overall_score"],
            category=computed["category"],
            soil_score=computed["soil_score"],
            climate_score=computed["climate_score"],
            water_score=computed["water_score"],
            limitations={"items": computed["limitations"]},
            improvements={"items": computed["improvements"]},
            result_json=computed["result_json"]
            | {
                "category_label": computed["category_label"],
                "water_source": computed["water_source"],
                "low_water_note": computed["low_water_note"],
            },
        )
        db.add(suitability)
        db.commit()
        db.refresh(suitability)

    return recommendation, suitability, {
        "soil": soil,
        "climate": climate,
        "water": water,
        "recommendation": recommendation,
        "suitability": suitability,
    }


def _snapshot(
    db: Session,
    user: User,
    land: Land,
    report_id: int,
    lang: str,
    generated_at: str,
    chain: dict,
) -> dict:
    soil: SoilAssessment = chain["soil"]
    climate: ClimateAssessment = chain["climate"]
    water: WaterAssessment | None = chain["water"]
    recommendation: CropRecommendation = chain["recommendation"]
    suitability: SuitabilityAssessment = chain["suitability"]
    metadata = model_metadata()

    def iso(value) -> str | None:
        return value.isoformat() if value else None

    return {
        "report_id": report_id,
        "language": lang,
        "generated_at": generated_at,
        "farmer": {
            "full_name": user.full_name,
            "email": user.email,
            "mobile_number": user.mobile_number,
            "district": user.district,
            "village": user.village,
        },
        "land": {
            "land_name": land.land_name,
            "state": land.state,
            "district": land.district,
            "taluk": land.taluk,
            "village": land.village,
            "latitude": land.latitude,
            "longitude": land.longitude,
            "land_area": land.land_area,
            "area_unit": land.area_unit,
            "soil_type": land.soil_type,
            "irrigation_source": land.irrigation_source,
            "previous_crop": land.previous_crop,
            "land_slope": land.land_slope,
            "elevation": land.elevation,
        },
        "soil": {
            "nitrogen": soil.nitrogen,
            "phosphorus": soil.phosphorus,
            "potassium": soil.potassium,
            "ph": soil.ph,
            "moisture": soil.moisture,
            "organic_carbon": soil.organic_carbon,
            "soil_type": soil.soil_type,
            "fertility_score": soil.fertility_score,
            "fertility_class": soil.fertility_class,
            "result_json": soil.result_json,
            "created_at": iso(soil.created_at),
        },
        "climate": {
            "temperature": climate.temperature,
            "humidity": climate.humidity,
            "rainfall": climate.rainfall,
            "season": climate.season,
            "weather_source": climate.weather_source,
            "is_manual": climate.is_manual,
            "fetched_at": iso(climate.fetched_at),
            "result_json": climate.result_json,
            "created_at": iso(climate.created_at),
        },
        "water": None
        if water is None
        else {
            "water_availability": water.water_availability,
            "irrigation_source": water.irrigation_source,
            "rainfall": water.rainfall,
            "soil_moisture": water.soil_moisture,
            "irrigation_method": water.irrigation_method,
            "water_quantity_liters": water.water_quantity_liters,
            "score": water.score,
            "risk_level": water.risk_level,
            "result_json": water.result_json,
            "created_at": iso(water.created_at),
        },
        "recommendation": {
            "recommended_crops": recommendation.recommended_crops,
            "model_name": recommendation.model_name,
            "model_accuracy": recommendation.model_accuracy,
            "created_at": iso(recommendation.created_at),
        },
        "suitability": {
            "crop_name": suitability.crop_name,
            "overall_score": suitability.overall_score,
            "category": suitability.category,
            "soil_score": suitability.soil_score,
            "climate_score": suitability.climate_score,
            "water_score": suitability.water_score,
            "limitations": (suitability.limitations or {}).get("items", []),
            "improvements": (suitability.improvements or {}).get("items", []),
            "result_json": suitability.result_json,
            "created_at": iso(suitability.created_at),
        },
        "model": {
            "name": metadata["model_name"],
            "accuracy": metadata["metrics"]["accuracy"],
            "trained_at": metadata["trained_at"],
            "classes": metadata["class_count"],
        },
    }


@router.get("/reports", response_model=list[ReportOut])
def list_reports(
    current_user: User = Depends(get_current_user), db: Session = Depends(get_db)
) -> list[Report]:
    land_ids = [row[0] for row in db.query(Land.id).filter(Land.user_id == current_user.id).all()]
    if not land_ids:
        return []
    return (
        db.query(Report)
        .filter(Report.land_id.in_(land_ids))
        .order_by(Report.created_at.desc())
        .all()
    )


@router.post("/lands/{land_id}/reports", response_model=ReportOut, status_code=status.HTTP_201_CREATED)
def create_report(
    land_id: int,
    payload: ReportCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Report:
    land = get_owned_land(land_id, current_user.id, db)
    _recommendation, _suitability, chain = _ensure_assessment_chain(db, land)
    generated_at = datetime.now(timezone.utc).isoformat()

    report = Report(
        land_id=land.id,
        report_type="land_assessment",
        language=payload.language,
    )
    db.add(report)
    db.commit()
    db.refresh(report)

    snapshot = _snapshot(db, current_user, land, report.id, payload.language, generated_at, chain)
    report.payload_json = snapshot
    db.commit()
    db.refresh(report)
    return report


@router.get("/reports/{report_id}/download")
def download_report(
    report_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Response:
    report = db.query(Report).filter(Report.id == report_id).first()
    if report is None:
        raise not_found("Report")
    land = db.query(Land).filter(Land.id == report.land_id).first()
    if land is None or land.user_id != current_user.id:
        raise not_found("Report")
    if not report.payload_json:
        raise api_error(status.HTTP_409_CONFLICT, "REPORT_EMPTY", "This report has no assessment data.")

    language = report.language if report.language in ("en", "ta") else "en"
    html_content = build_report_html(report.payload_json, language)
    try:
        pdf_bytes = render_pdf(html_content, language)
    except PdfUnavailable as exc:
        raise api_error(status.HTTP_503_SERVICE_UNAVAILABLE, "PDF_UNAVAILABLE", str(exc)) from exc

    filename = f"land-assessment-report-{report.id}-{language}.pdf"
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )
