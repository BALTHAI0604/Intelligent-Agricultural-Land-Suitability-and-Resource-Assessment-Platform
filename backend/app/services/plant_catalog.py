"""Expandable plant catalogue: seed data loading and bilingual metadata helpers."""

from __future__ import annotations

import json
from datetime import datetime, timezone
from functools import lru_cache
from pathlib import Path
from typing import Any

import sqlalchemy as sa

SEED_PATH = Path(__file__).resolve().parents[1] / "data" / "plants_seed.json"

CATEGORY_ORDER = [
    "cereals", "millets", "pulses", "vegetables", "fruits", "oilseeds",
    "commercial", "plantation", "spices", "medicinal", "flowering", "trees",
    "fodder", "other",
]

CATEGORY_LABELS: dict[str, dict[str, str]] = {
    "cereals": {"en": "Cereals", "ta": "தானியங்கள்"},
    "millets": {"en": "Millets", "ta": "சிறுதானியங்கள்"},
    "pulses": {"en": "Pulses", "ta": "பருப்பு வகைகள்"},
    "vegetables": {"en": "Vegetables", "ta": "காய்கறிகள்"},
    "fruits": {"en": "Fruits", "ta": "பழங்கள்"},
    "oilseeds": {"en": "Oilseeds", "ta": "எண்ணெய் வித்துகள்"},
    "commercial": {"en": "Commercial Crops", "ta": "வணிகப் பயிர்கள்"},
    "plantation": {"en": "Plantation Crops", "ta": "தோட்டப் பயிர்கள்"},
    "spices": {"en": "Spices", "ta": "மசாலாப் பயிர்கள்"},
    "medicinal": {"en": "Medicinal Plants", "ta": "மருத்துவத் தாவரங்கள்"},
    "flowering": {"en": "Flowering Plants", "ta": "பூக்களும் அலங்காரத் தாவரங்கள்"},
    "trees": {"en": "Trees", "ta": "மரங்கள்"},
    "fodder": {"en": "Fodder Crops", "ta": "தீவனப் பயிர்கள்"},
    "other": {"en": "Other Regional Crops", "ta": "பிற பிராந்தியப் பயிர்கள்"},
}

SEASON_LABELS: dict[str, dict[str, str]] = {
    "sornavari": {"en": "Chithirai / Sornavari (Apr–May)", "ta": "சித்திரை / சோர்ணவாரி (ஏப்ரல்–மே)"},
    "kar": {"en": "Kaar (Jun–Jul)", "ta": "கார் (ஜூன்–ஜூலை)"},
    "samba": {"en": "Samba (Aug–Sep)", "ta": "சம்பா (ஆகஸ்ட்–செப்டம்பர்)"},
    "navarai": {"en": "Navarai (Dec–Jan)", "ta": "நவரை (டிசம்பர்–ஜனவரி)"},
    "kharif": {"en": "Kharif (Jun–Sep)", "ta": "காரிஃப் (ஜூன்–செப்டம்பர்)"},
    "rabi": {"en": "Rabi (Oct–Feb)", "ta": "ராபி (அக்டோபர்–பிப்ரவரி)"},
    "zaid": {"en": "Zaid / Summer (Mar–Jun)", "ta": "சாய்த் / வேனில் (மார்ச்–ஜூன்)"},
    "perennial": {"en": "Perennial", "ta": "நிலையான பயிர்"},
    "year_round": {"en": "Year-round (with irrigation)", "ta": "ஆண்டு முழுவதும் (பாசனத்துடன்)"},
}

WATER_NEED_LABELS: dict[str, dict[str, str]] = {
    "low": {"en": "Low", "ta": "குறைவு"},
    "moderate": {"en": "Moderate", "ta": "மிதம்"},
    "high": {"en": "High", "ta": "அதிகம்"},
    "very_high": {"en": "Very high", "ta": "மிக அதிகம்"},
}


@lru_cache(maxsize=1)
def load_seed_records() -> list[dict[str, Any]]:
    if not SEED_PATH.exists():
        return []
    records = json.loads(SEED_PATH.read_text(encoding="utf-8"))
    if not isinstance(records, list):
        raise ValueError("plants_seed.json must contain a JSON array")
    return records


def seed_plants(bind: Any) -> int:
    """Idempotently insert/update the plant catalogue without touching user data.

    Accepts a SQLAlchemy Connection or Session. Only the `plants` table is written.
    """
    records = load_seed_records()
    if not records:
        return 0

    from sqlalchemy.engine import Connection as _Connection

    connection = bind if isinstance(bind, _Connection) else bind.connection()
    json_columns = {
        "soil_types", "ph", "temp_c", "humidity_pct", "rainfall_mm",
        "nutrients", "season_codes", "elevation_m",
    }
    column_names = (
        "plant_key", "name_en", "name_ta", "scientific_name", "category",
        "description_en", "description_ta", "soil_en", "soil_ta", "soil_types",
        "ph", "temp_c", "humidity_pct", "rainfall_mm", "nutrients",
        "water_need", "water_mm", "water_en", "water_ta", "season_en", "season_ta",
        "season_codes", "elevation_m", "slope_max_deg", "guidance_en", "guidance_ta",
        "data_source_en", "data_source_ta", "ml_supported",
        "created_at", "updated_at",
    )
    table = sa.table(
        "plants",
        *[
            sa.column(name, sa.JSON()) if name in json_columns else sa.column(name)
            for name in column_names
        ],
    )

    existing = {
        row[0]: dict(row._mapping)
        for row in connection.execute(sa.select(table)).fetchall()
    }
    now = datetime.now(timezone.utc)
    written = 0
    for record in records:
        values = {column.key: record[column.key] for column in table.columns if column.key in record}
        current = existing.get(record["plant_key"])
        if current is not None:
            changed = any(current.get(key) != value for key, value in values.items())
            if changed:
                values["updated_at"] = now
                connection.execute(
                    table.update()
                    .where(table.c.plant_key == record["plant_key"])
                    .values(**values)
                )
        else:
            values["created_at"] = now
            values["updated_at"] = now
            connection.execute(table.insert().values(**values))
        written += 1
    return written


def category_label(key: str, lang: str) -> str:
    return CATEGORY_LABELS.get(key, {"en": key.replace("_", " ").title(), "ta": key}).get(
        "en" if lang == "en" else "ta", key
    )


def plant_image_url(category: str) -> str:
    """Local illustrative category artwork bundled with the frontend."""
    return f"/plants/{category}.svg"


def to_catalog_entry(plant: Any) -> dict[str, Any]:
    """Serialize a Plant ORM row into a language-neutral API payload.

    Both languages are always included so switching UI language never changes
    recommendation ordering or the underlying assessment.
    """
    return {
        "plant_key": plant.plant_key,
        "name_en": plant.name_en,
        "name_ta": plant.name_ta,
        "scientific_name": plant.scientific_name,
        "category": plant.category,
        "category_en": category_label(plant.category, "en"),
        "category_ta": category_label(plant.category, "ta"),
        "image_url": plant_image_url(plant.category),
        "description_en": plant.description_en,
        "description_ta": plant.description_ta,
        "soil_en": plant.soil_en,
        "soil_ta": plant.soil_ta,
        "soil_types": plant.soil_types,
        "ph": plant.ph,
        "temp_c": plant.temp_c,
        "humidity_pct": plant.humidity_pct,
        "rainfall_mm": plant.rainfall_mm,
        "nutrients": plant.nutrients,
        "water_need": plant.water_need,
        "water_need_en": WATER_NEED_LABELS.get(plant.water_need, {}).get("en", plant.water_need),
        "water_need_ta": WATER_NEED_LABELS.get(plant.water_need, {}).get("ta", plant.water_need),
        "water_mm": plant.water_mm,
        "water_en": plant.water_en,
        "water_ta": plant.water_ta,
        "season_en": plant.season_en,
        "season_ta": plant.season_ta,
        "season_codes": plant.season_codes,
        "elevation_m": plant.elevation_m,
        "slope_max_deg": plant.slope_max_deg,
        "guidance_en": plant.guidance_en,
        "guidance_ta": plant.guidance_ta,
        "data_source_en": plant.data_source_en,
        "data_source_ta": plant.data_source_ta,
        "ml_supported": bool(plant.ml_supported),
    }
