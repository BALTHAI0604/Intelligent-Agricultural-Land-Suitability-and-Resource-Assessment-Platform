"""Land management APIs (user-scoped CRUD)."""

from __future__ import annotations

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from ..database import get_db
from ..errors import api_error, not_found
from ..models import Land, User
from ..schemas import LandCreate, LandOut, LandUpdate
from ..security import get_current_user

router = APIRouter(prefix="/lands", tags=["Land Management"])


def get_owned_land(land_id: int, user_id: int, db: Session) -> Land:
    land = db.query(Land).filter(Land.id == land_id).first()
    if land is None:
        raise not_found("Land")
    if land.user_id != user_id:
        raise api_error(status.HTTP_404_NOT_FOUND, "NOT_FOUND", "Land was not found.")
    return land


@router.get("", response_model=list[LandOut])
def list_lands(
    current_user: User = Depends(get_current_user), db: Session = Depends(get_db)
) -> list[Land]:
    return (
        db.query(Land)
        .filter(Land.user_id == current_user.id)
        .order_by(Land.created_at.desc())
        .all()
    )


@router.post("", response_model=LandOut, status_code=status.HTTP_201_CREATED)
def create_land(
    payload: LandCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Land:
    land = Land(user_id=current_user.id, **payload.model_dump())
    db.add(land)
    db.commit()
    db.refresh(land)
    return land


@router.get("/{land_id}", response_model=LandOut)
def get_land(
    land_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Land:
    return get_owned_land(land_id, current_user.id, db)


@router.put("/{land_id}", response_model=LandOut)
def update_land(
    land_id: int,
    payload: LandUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Land:
    land = get_owned_land(land_id, current_user.id, db)
    for key, value in payload.model_dump(exclude_unset=True).items():
        setattr(land, key, value)
    db.commit()
    db.refresh(land)
    return land


@router.delete("/{land_id}")
def delete_land(
    land_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    land = get_owned_land(land_id, current_user.id, db)
    db.delete(land)
    db.commit()
    return {"message": "Land deleted successfully."}
