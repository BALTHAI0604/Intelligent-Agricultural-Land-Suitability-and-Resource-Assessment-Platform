"""Unified assessment history."""

from __future__ import annotations

from fastapi import APIRouter, Depends, Response, status
from sqlalchemy.orm import Session

from ..database import get_db
from ..errors import api_error
from ..models import (
    ClimateAssessment,
    CropRecommendation,
    Land,
    SoilAssessment,
    SuitabilityAssessment,
    User,
    WaterAssessment,
)
from ..schemas import HistoryItem
from ..security import get_current_user
from ..services.summary import build_history
from .lands import get_owned_land

router = APIRouter(tags=["Assessment History"])

HISTORY_MODELS = {
    "soil": SoilAssessment,
    "climate": ClimateAssessment,
    "water": WaterAssessment,
    "crops": CropRecommendation,
    "suitability": SuitabilityAssessment,
}


@router.get("/history", response_model=list[HistoryItem])
def history(
    current_user: User = Depends(get_current_user), db: Session = Depends(get_db)
) -> list[dict]:
    lands = db.query(Land).filter(Land.user_id == current_user.id).all()
    return build_history(db, lands, limit=200)


@router.delete("/history/{item_type}/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_history_item(
    item_type: str,
    item_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Response:
    model = HISTORY_MODELS.get(item_type)
    if model is None:
        raise api_error(
            status.HTTP_404_NOT_FOUND,
            "UNKNOWN_ASSESSMENT_TYPE",
            "Unknown assessment type.",
        )
    record = db.get(model, item_id)
    if record is None:
        raise api_error(
            status.HTTP_404_NOT_FOUND,
            "ASSESSMENT_NOT_FOUND",
            "Assessment not found.",
        )
    get_owned_land(record.land_id, current_user.id, db)
    db.delete(record)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
