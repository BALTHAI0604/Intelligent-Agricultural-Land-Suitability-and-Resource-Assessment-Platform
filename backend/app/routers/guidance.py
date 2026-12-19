"""Agricultural guidance content."""

from __future__ import annotations

from fastapi import APIRouter

from ..schemas import GuidanceOut
from ..services.guidance import get_guidance

router = APIRouter(tags=["Agricultural Guidance"])


@router.get("/guidance", response_model=GuidanceOut)
def guidance() -> GuidanceOut:
    return GuidanceOut(**get_guidance())
