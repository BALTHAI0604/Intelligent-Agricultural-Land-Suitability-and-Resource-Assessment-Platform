"""Soil analysis APIs."""

from __future__ import annotations

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import SoilAssessment, User
from ..schemas import SoilAssessmentCreate, SoilAssessmentOut
from ..security import get_current_user
from ..services.soil import assess_soil
from .lands import get_owned_land

router = APIRouter(tags=["Soil Analysis"])


@router.get("/lands/{land_id}/soil-assessments", response_model=list[SoilAssessmentOut])
def list_soil_assessments(
    land_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[SoilAssessment]:
    get_owned_land(land_id, current_user.id, db)
    return (
        db.query(SoilAssessment)
        .filter(SoilAssessment.land_id == land_id)
        .order_by(SoilAssessment.created_at.desc())
        .all()
    )


@router.post(
    "/lands/{land_id}/soil-assessments",
    response_model=SoilAssessmentOut,
    status_code=status.HTTP_201_CREATED,
)
def create_soil_assessment(
    land_id: int,
    payload: SoilAssessmentCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> SoilAssessment:
    get_owned_land(land_id, current_user.id, db)
    result = assess_soil(
        nitrogen=payload.nitrogen,
        phosphorus=payload.phosphorus,
        potassium=payload.potassium,
        ph=payload.ph,
        moisture=payload.moisture,
        soil_type=payload.soil_type,
        organic_carbon=payload.organic_carbon,
    )
    assessment = SoilAssessment(
        land_id=land_id,
        nitrogen=payload.nitrogen,
        phosphorus=payload.phosphorus,
        potassium=payload.potassium,
        ph=payload.ph,
        moisture=payload.moisture,
        soil_type=payload.soil_type,
        organic_carbon=payload.organic_carbon,
        fertility_score=result["fertility_score"],
        fertility_class=result["fertility_class"],
        notes=payload.notes,
        result_json=result,
    )
    db.add(assessment)
    db.commit()
    db.refresh(assessment)
    return assessment
