"""Load the trained Random Forest model and make real predictions."""

from __future__ import annotations

import json
from functools import lru_cache
from typing import Any

import joblib
import pandas as pd

from ..config import settings
from .crops import crop_info


class ModelUnavailable(RuntimeError):
    pass


@lru_cache
def _load() -> tuple[Any, dict]:
    if not settings.model_path.exists() or not settings.metadata_path.exists():
        raise ModelUnavailable(
            "The trained model is missing. Run 'python train_model.py' inside the backend folder."
        )
    model = joblib.load(settings.model_path)
    metadata = json.loads(settings.metadata_path.read_text(encoding="utf-8"))
    return model, metadata


def model_metadata() -> dict:
    _, metadata = _load()
    return metadata


def model_info() -> dict:
    _, metadata = _load()
    return {
        "model_name": metadata["model_name"],
        "trained_at": metadata["trained_at"],
        "classes": metadata["classes"],
        "class_count": metadata["class_count"],
        "metrics": metadata["metrics"],
        "features": metadata["features"],
        "feature_importances": metadata["feature_importances"],
        "dataset": metadata["dataset"],
        "confusion_matrix": metadata["confusion_matrix"],
        "notes": metadata["notes"],
    }


def predict_probabilities(features: dict[str, float]) -> dict[str, float]:
    """Return closed-set Random Forest class probabilities keyed by crop label.

    Probabilities are only meaningful for the 22 classes in the public training
    dataset; the hybrid engine gates them against agronomic suitability rules
    and the crop's training distribution before using them for ranking.
    """
    model, metadata = _load()
    order = metadata["features"]
    values = []
    for feature in order:
        value = features.get(feature)
        if value is None:
            raise ValueError(f"Missing required feature: {feature}")
        values.append(float(value))
    X = pd.DataFrame([values], columns=order)
    probabilities = model.predict_proba(X)[0]
    return {str(label): float(prob) for label, prob in zip(model.classes_, probabilities)}


def predict_top3(features: dict[str, float], top_n: int = 3) -> dict:
    model, metadata = _load()
    order = metadata["features"]
    values = []
    for feature in order:
        value = features.get(feature)
        if value is None:
            raise ValueError(f"Missing required feature: {feature}")
        values.append(float(value))

    # Use a DataFrame with the training column names to keep scikit-learn happy.
    X = pd.DataFrame([values], columns=order)
    probabilities = model.predict_proba(X)[0]
    classes = list(model.classes_)
    ranked = sorted(zip(classes, probabilities), key=lambda pair: pair[1], reverse=True)[:top_n]

    results = []
    for rank, (label, prob) in enumerate(ranked, start=1):
        info = crop_info(str(label))
        results.append(
            {
                "rank": rank,
                "crop": str(label),
                "name_en": info["en"],
                "name_ta": info["ta"],
                "score": round(float(prob), 4),
                "score_percent": round(float(prob) * 100, 1),
                "description_en": info["description_en"],
                "description_ta": info["description_ta"],
                "season_en": info["season_en"],
                "season_ta": info["season_ta"],
                "water_en": info["water_en"],
                "water_ta": info["water_ta"],
            }
        )

    return {
        "crops": results,
        "model_name": metadata["model_name"],
        "model_accuracy": metadata["metrics"]["accuracy"],
        "note_en": (
            "These scores are Random Forest class probabilities for the given soil and weather values. "
            "They are not a guarantee that a crop will succeed. Confirm with local soil testing and your "
            "agricultural officer, especially before a large investment."
        ),
        "note_ta": (
            "இவை கொடுக்கப்பட்ட மண் மற்றும் வானிலை மதிப்புகளுக்கான Random Forest வகைப்பாட்டு நிகழ்தகவுகள். "
            "பயிர் நிச்சயமாக வெற்றி பெறும் என்ற உறுதி அல்ல. பெரிய முதலீட்டுக்கு முன் உள்ளூர் மண் பரிசோதனை "
            "மற்றும் விவசாய அதிகாரியின் ஆலோசனையைப் பெறுங்கள்."
        ),
    }
