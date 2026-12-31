"""Build a single, language-neutral land context from real assessment records."""

from __future__ import annotations

from typing import Any

from fastapi import status
from sqlalchemy.orm import Session

from ..errors import api_error
from ..models import ClimateAssessment, Land, SoilAssessment, WaterAssessment

OVERRIDE_TO_FEATURE = {
    "nitrogen": "N",
    "phosphorus": "P",
    "potassium": "K",
    "ph": "ph",
    "temperature": "temperature",
    "humidity": "humidity",
    "rainfall": "rainfall",
}


def build_land_context(
    db: Session,
    land: Land,
    overrides: dict[str, Any] | None = None,
) -> dict[str, Any]:
    """Merge the latest soil, climate and water assessments with optional overrides."""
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
    water = (
        db.query(WaterAssessment)
        .filter(WaterAssessment.land_id == land.id)
        .order_by(WaterAssessment.created_at.desc())
        .first()
    )

    overrides = overrides or {}
    soil_values = {
        "nitrogen": overrides.get("nitrogen") if overrides.get("nitrogen") is not None else (soil.nitrogen if soil else None),
        "phosphorus": overrides.get("phosphorus") if overrides.get("phosphorus") is not None else (soil.phosphorus if soil else None),
        "potassium": overrides.get("potassium") if overrides.get("potassium") is not None else (soil.potassium if soil else None),
        "ph": overrides.get("ph") if overrides.get("ph") is not None else (soil.ph if soil else None),
        "fertility_score": soil.fertility_score if soil else None,
        "soil_type": overrides.get("soil_type") or (soil.soil_type if soil else land.soil_type),
    }
    climate_values = {
        "temperature": overrides.get("temperature") if overrides.get("temperature") is not None else (climate.temperature if climate else None),
        "humidity": overrides.get("humidity") if overrides.get("humidity") is not None else (climate.humidity if climate else None),
        "rainfall": overrides.get("rainfall") if overrides.get("rainfall") is not None else (climate.rainfall if climate else None),
        "season": overrides.get("season") or (climate.season if climate else None),
        "weather_source": climate.weather_source if climate else None,
        "is_manual": climate.is_manual if climate else None,
    }

    required = [
        soil_values["nitrogen"], soil_values["phosphorus"], soil_values["potassium"],
        soil_values["ph"], climate_values["temperature"], climate_values["humidity"],
        climate_values["rainfall"],
    ]
    if any(value is None for value in required):
        missing = [
            OVERRIDE_TO_FEATURE[key]
            for key, value in (
                ("nitrogen", soil_values["nitrogen"]),
                ("phosphorus", soil_values["phosphorus"]),
                ("potassium", soil_values["potassium"]),
                ("ph", soil_values["ph"]),
                ("temperature", climate_values["temperature"]),
                ("humidity", climate_values["humidity"]),
                ("rainfall", climate_values["rainfall"]),
            )
            if value is None
        ]
        raise api_error(
            status.HTTP_400_BAD_REQUEST,
            "MISSING_FEATURES",
            "Complete soil analysis and climate analysis for this land before recommending plants.",
            {"missing_features": missing},
        )

    water_dict = None
    if water is not None:
        water_dict = {
            "id": water.id,
            "score": water.score,
            "risk_level": water.risk_level,
            "water_availability": water.water_availability,
            "irrigation_method": water.irrigation_method,
            "irrigation_source": water.irrigation_source,
            "rainfall": water.rainfall,
            "soil_moisture": water.soil_moisture,
        }

    land_dict = {
        "id": land.id,
        "land_name": land.land_name,
        "district": land.district,
        "state": land.state,
        "soil_type": land.soil_type,
        "irrigation_source": land.irrigation_source,
        "land_slope": land.land_slope,
        "elevation": land.elevation,
        "latitude": land.latitude,
        "longitude": land.longitude,
    }

    features = {
        "N": float(soil_values["nitrogen"]),
        "P": float(soil_values["phosphorus"]),
        "K": float(soil_values["potassium"]),
        "temperature": float(climate_values["temperature"]),
        "humidity": float(climate_values["humidity"]),
        "ph": float(soil_values["ph"]),
        "rainfall": float(climate_values["rainfall"]),
    }

    return {
        "soil": soil_values,
        "climate": climate_values,
        "land": land_dict,
        "water": water_dict,
        "features": features,
    }
