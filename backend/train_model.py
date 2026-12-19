"""Train the crop recommendation model from the public dataset.

Usage (from the backend/ folder):
    ..\\backend\\venv\\Scripts\\python.exe train_model.py

Outputs:
    app/ml_model/crop_model.joblib
    app/ml_model/metadata.json

The script uses only the 7 features present in the dataset:
N, P, K, temperature, humidity, ph, rainfall.
It prints real evaluation metrics and saves them to metadata.json.
"""

from __future__ import annotations

import json
from datetime import datetime, timezone
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import accuracy_score, classification_report, confusion_matrix, f1_score, precision_score, recall_score
from sklearn.model_selection import StratifiedKFold, cross_val_score, train_test_split

ROOT = Path(__file__).resolve().parents[1]
DATASET = ROOT / "dataset" / "crop_recommendation.csv"
MODEL_DIR = Path(__file__).resolve().parent / "app" / "ml_model"
MODEL_PATH = MODEL_DIR / "crop_model.joblib"
METADATA_PATH = MODEL_DIR / "metadata.json"

FEATURES = ["N", "P", "K", "temperature", "humidity", "ph", "rainfall"]
TARGET = "label"
RANDOM_STATE = 42


def main() -> None:
    if not DATASET.exists():
        raise SystemExit(f"Dataset not found: {DATASET}")

    df = pd.read_csv(DATASET)
    missing = [c for c in FEATURES + [TARGET] if c not in df.columns]
    if missing:
        raise SystemExit(f"Dataset missing columns: {missing}")

    # Basic cleaning
    before = len(df)
    df = df.dropna(subset=FEATURES + [TARGET]).copy()
    for col in FEATURES:
        df[col] = pd.to_numeric(df[col], errors="coerce")
    df = df.dropna(subset=FEATURES)
    dropped = before - len(df)

    X = df[FEATURES]
    y = df[TARGET].astype(str).str.strip().str.lower()

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=RANDOM_STATE, stratify=y
    )

    model = RandomForestClassifier(
        n_estimators=300,
        max_depth=None,
        min_samples_split=2,
        min_samples_leaf=1,
        random_state=RANDOM_STATE,
        n_jobs=-1,
        class_weight="balanced_subsample",
    )
    model.fit(X_train, y_train)

    y_pred = model.predict(X_test)
    accuracy = float(accuracy_score(y_test, y_pred))
    precision_macro = float(precision_score(y_test, y_pred, average="macro", zero_division=0))
    recall_macro = float(recall_score(y_test, y_pred, average="macro", zero_division=0))
    f1_macro = float(f1_score(y_test, y_pred, average="macro", zero_division=0))
    precision_weighted = float(precision_score(y_test, y_pred, average="weighted", zero_division=0))
    recall_weighted = float(recall_score(y_test, y_pred, average="weighted", zero_division=0))
    f1_weighted = float(f1_score(y_test, y_pred, average="weighted", zero_division=0))

    labels = sorted(y.unique().tolist())
    cm = confusion_matrix(y_test, y_pred, labels=labels).tolist()
    report = classification_report(y_test, y_pred, output_dict=True, zero_division=0)

    cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=RANDOM_STATE)
    cv_scores = cross_val_score(model, X, y, cv=cv, scoring="accuracy", n_jobs=-1)

    importances = [
        {"feature": name, "importance": round(float(score), 6)}
        for name, score in sorted(zip(FEATURES, model.feature_importances_), key=lambda x: x[1], reverse=True)
    ]

    # Real per-crop feature distributions, used by the explainable rule-based
    # suitability assessment (not by the classifier itself).
    crop_profiles: dict[str, dict[str, dict[str, float]]] = {}
    for label, group in df.groupby(y):
        profile: dict[str, dict[str, float]] = {}
        for feature in FEATURES:
            q = group[feature].quantile([0.1, 0.25, 0.5, 0.75, 0.9])
            profile[feature] = {
                "p10": round(float(q.loc[0.10]), 2),
                "p25": round(float(q.loc[0.25]), 2),
                "p50": round(float(q.loc[0.50]), 2),
                "p75": round(float(q.loc[0.75]), 2),
                "p90": round(float(q.loc[0.90]), 2),
            }
        crop_profiles[str(label)] = profile

    metadata = {
        "model_name": "RandomForestClassifier",
        "library": "scikit-learn",
        "trained_at": datetime.now(timezone.utc).isoformat(),
        "dataset": {
            "path": str(DATASET.relative_to(ROOT)).replace("\\", "/"),
            "source": "Public crop recommendation dataset (Harvestify/Kaggle distribution). See dataset/README.md.",
            "rows_total": int(len(df)),
            "rows_dropped_missing_or_invalid": int(dropped),
            "train_rows": int(len(X_train)),
            "test_rows": int(len(X_test)),
        },
        "features": FEATURES,
        "target": TARGET,
        "classes": labels,
        "class_count": len(labels),
        "metrics": {
            "accuracy": round(accuracy, 6),
            "precision_macro": round(precision_macro, 6),
            "recall_macro": round(recall_macro, 6),
            "f1_macro": round(f1_macro, 6),
            "precision_weighted": round(precision_weighted, 6),
            "recall_weighted": round(recall_weighted, 6),
            "f1_weighted": round(f1_weighted, 6),
            "cross_validation_5fold_accuracy_mean": round(float(cv_scores.mean()), 6),
            "cross_validation_5fold_accuracy_std": round(float(cv_scores.std()), 6),
        },
        "confusion_matrix": {"labels": labels, "matrix": cm},
        "classification_report": report,
        "feature_importances": importances,
        "crop_profiles": crop_profiles,
        "parameters": model.get_params(),
        "notes": [
            "Model scores are class probabilities from Random Forest, not a guarantee of successful cultivation.",
            "The model only supports crops present in the training dataset.",
            "Predictions should be combined with local soil tests, weather and agricultural officer advice.",
        ],
    }

    MODEL_DIR.mkdir(parents=True, exist_ok=True)
    joblib.dump(model, MODEL_PATH)
    METADATA_PATH.write_text(json.dumps(metadata, indent=2, ensure_ascii=False), encoding="utf-8")

    print("=== Crop Recommendation Model Training ===")
    print(f"Rows used: {len(df)} (dropped {dropped})")
    print(f"Train/Test: {len(X_train)}/{len(X_test)}")
    print(f"Accuracy:  {accuracy:.4f}")
    print(f"Precision (macro): {precision_macro:.4f}")
    print(f"Recall (macro):    {recall_macro:.4f}")
    print(f"F1 (macro):        {f1_macro:.4f}")
    print(f"CV5 accuracy:      {cv_scores.mean():.4f} +/- {cv_scores.std():.4f}")
    print(f"Classes ({len(labels)}): {', '.join(labels)}")
    print(f"Saved model:    {MODEL_PATH}")
    print(f"Saved metadata: {METADATA_PATH}")


if __name__ == "__main__":
    main()
