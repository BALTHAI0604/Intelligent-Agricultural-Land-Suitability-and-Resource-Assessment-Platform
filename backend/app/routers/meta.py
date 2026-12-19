"""Public reference data used by forms and the About page."""

from __future__ import annotations

from fastapi import APIRouter

from ..config import settings
from ..services.crops import ML_CROPS, NOT_IN_MODEL, crop_info
from ..services.ml import ModelUnavailable, model_info

router = APIRouter(tags=["Platform Metadata"])

TAMIL_NADU_DISTRICTS = [
    "Ariyalur", "Chengalpattu", "Chennai", "Coimbatore", "Cuddalore", "Dharmapuri",
    "Dindigul", "Erode", "Kallakurichi", "Kanchipuram", "Kanyakumari", "Karur",
    "Krishnagiri", "Madurai", "Mayiladuthurai", "Nagapattinam", "Namakkal",
    "Nilgiris", "Perambalur", "Pudukkottai", "Ramanathapuram", "Ranipet",
    "Salem", "Sivaganga", "Tenkasi", "Thanjavur", "Theni", "Thoothukudi",
    "Tiruchirappalli", "Tirunelveli", "Tirupathur", "Tiruppur", "Tiruvallur",
    "Tiruvannamalai", "Tiruvarur", "Vellore", "Viluppuram", "Virudhunagar",
]

SOIL_TYPES = ["Red loam", "Black cotton soil", "Alluvial", "Sandy loam", "Clay loam", "Sandy", "Laterite", "Saline"]
IRRIGATION_SOURCES = ["Borewell", "Open well", "River", "Canal", "Rainwater", "Farm pond"]
IRRIGATION_METHODS = ["drip", "sprinkler", "flood", "rainfed", "unknown"]
SEASONS = [
    {"key": "sornavari", "en": "Chithirai (Apr-May)", "ta": "சித்திரை (ஏப்ரல்-மே)"},
    {"key": "aadi", "en": "Aadi (Jul-Aug)", "ta": "ஆடி (ஜூலை-ஆகஸ்ட்)"},
    {"key": "purattasi", "en": "Purattasi (Sep-Oct)", "ta": "புரட்டாசி (செப்டம்பர்-அக்டோபர்)"},
    {"key": "thai", "en": "Thai (Jan-Feb)", "ta": "தை (ஜனவரி-பிப்ரவரி)"},
    {"key": "navarai", "en": "Margazhi (Dec-Jan)", "ta": "மார்கழி (டிசம்பர்-ஜனவரி)"},
    {"key": "kharif", "en": "Kharif", "ta": "காரிஃப்"},
    {"key": "rabi", "en": "Rabi", "ta": "ராபி"},
    {"key": "summer", "en": "Summer", "ta": "கோடை"},
]


@router.get("/meta")
def meta() -> dict:
    model_available = True
    model = None
    try:
        model = model_info()
    except ModelUnavailable:
        model_available = False

    return {
        "app_name": settings.app_name,
        "version": settings.version,
        "districts": TAMIL_NADU_DISTRICTS,
        "soil_types": SOIL_TYPES,
        "irrigation_sources": IRRIGATION_SOURCES,
        "irrigation_methods": IRRIGATION_METHODS,
        "seasons": SEASONS,
        "area_units": ["acres", "hectares", "cents"],
        "supported_crops": [
            {
                "key": key,
                "name_en": crop_info(key)["en"],
                "name_ta": crop_info(key)["ta"],
            }
            for key in ML_CROPS
        ],
        "not_in_model": NOT_IN_MODEL,
        "model_available": model_available,
        "model": {
            "model_name": model["model_name"],
            "trained_at": model["trained_at"],
            "class_count": model["class_count"],
            "metrics": model["metrics"],
            "dataset": model["dataset"],
            "feature_importances": model["feature_importances"],
            "confusion_matrix": model["confusion_matrix"],
            "notes": model["notes"],
        }
        if model
        else None,
    }
