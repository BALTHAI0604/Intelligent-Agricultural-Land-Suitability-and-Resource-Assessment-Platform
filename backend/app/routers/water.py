"""Water resource assessment APIs."""

from __future__ import annotations

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import User, WaterAssessment
from ..schemas import WaterAssessmentCreate, WaterAssessmentOut
from ..security import get_current_user
from ..services.water import assess_water
from .lands import get_owned_land

router = APIRouter(tags=["Water Resource Assessment"])


@router.get("/lands/{land_id}/water-assessments", response_model=list[WaterAssessmentOut])
def list_water_assessments(
    land_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[WaterAssessment]:
    get_owned_land(land_id, current_user.id, db)
    return (
        db.query(WaterAssessment)
        .filter(WaterAssessment.land_id == land_id)
        .order_by(WaterAssessment.created_at.desc())
        .all()
    )


@router.post(
    "/lands/{land_id}/water-assessments",
    response_model=WaterAssessmentOut,
    status_code=status.HTTP_201_CREATED,
)
def create_water_assessment(
    land_id: int,
    payload: WaterAssessmentCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> WaterAssessment:
    get_owned_land(land_id, current_user.id, db)
    result = assess_water(
        water_availability=payload.water_availability,
        irrigation_source=payload.irrigation_source,
        rainfall=payload.rainfall,
        soil_moisture=payload.soil_moisture,
        irrigation_method=payload.irrigation_method,
        water_quantity_liters=payload.water_quantity_liters,
    )
    assessment = WaterAssessment(
        land_id=land_id,
        water_availability=payload.water_availability,
        irrigation_source=payload.irrigation_source,
        rainfall=payload.rainfall,
        soil_moisture=payload.soil_moisture,
        irrigation_method=payload.irrigation_method,
        water_quantity_liters=payload.water_quantity_liters,
        score=result["score"],
        risk_level=result["risk_level"],
        result_json=result,
    )
    db.add(assessment)
    db.commit()
    db.refresh(assessment)
    return assessment
