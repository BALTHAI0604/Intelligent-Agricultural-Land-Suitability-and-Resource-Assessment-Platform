"""Explainable, rule-based land suitability assessment.

Crop-specific comfortable ranges are derived from the 10th-90th percentile of
each crop in the public training dataset. This is combined with general
agronomic water and slope guidance. The result is a transparent screening
score, NOT a scientifically validated field trial outcome.
"""

from __future__ import annotations

from typing import Any

from .crops import crop_info, normalize_crop_key

WEIGHTS = {"soil": 0.35, "climate": 0.30, "water": 0.25, "geography": 0.10}

CATEGORY_LABELS = {
    "S1": {"en": "S1 — Highly suitable", "ta": "S1 — மிகவும் ஏற்றது"},
    "S2": {"en": "S2 — Moderately suitable", "ta": "S2 — மிதமாக ஏற்றது"},
    "S3": {"en": "S3 — Marginally suitable", "ta": "S3 — சிறிதளவு ஏற்றது"},
    "N": {"en": "N — Not suitable", "ta": "N — ஏற்றதல்ல"},
}


def _band_score(value: float, profile: dict[str, float]) -> float:
    p10, p25, p75, p90 = profile["p10"], profile["p25"], profile["p75"], profile["p90"]
    if p25 <= value <= p75:
        return 100.0
    if p10 <= value <= p90:
        return 78.0
    if value < p10:
        span = max(p25 - p10, 1.0)
        return max(5.0, 78.0 - ((p10 - value) / span) * 60.0)
    span = max(p90 - p75, 1.0)
    return max(5.0, 78.0 - ((value - p90) / span) * 60.0)


def _category(score: float) -> str:
    if score >= 80:
        return "S1"
    if score >= 65:
        return "S2"
    if score >= 50:
        return "S3"
    return "N"


def _fmt(value: float) -> str:
    return f"{value:g}"


def assess_suitability(
    crop_key: str,
    soil: dict[str, Any],
    climate: dict[str, Any],
    water: dict[str, Any] | None,
    land: dict[str, Any],
    crop_profiles: dict[str, Any],
) -> dict:
    key = normalize_crop_key(crop_key)
    if key not in crop_profiles:
        raise ValueError(
            f"Crop '{crop_key}' is not supported by the trained dataset. "
            "Suitability can only be calculated for crops present in the model metadata."
        )

    profile = crop_profiles[key]
    info = crop_info(key)

    # ----- Soil component -------------------------------------------------
    soil_nutrients = {
        "N": _band_score(float(soil["nitrogen"]), profile["N"]),
        "P": _band_score(float(soil["phosphorus"]), profile["P"]),
        "K": _band_score(float(soil["potassium"]), profile["K"]),
    }
    ph_score = _band_score(float(soil["ph"]), profile["ph"])
    soil_score = round(
        soil_nutrients["N"] * 0.20
        + soil_nutrients["P"] * 0.20
        + soil_nutrients["K"] * 0.20
        + ph_score * 0.25
        + min(100.0, float(soil.get("fertility_score", 60))) * 0.15,
        1,
    )

    # ----- Climate component ---------------------------------------------
    climate_scores = {
        "temperature": _band_score(float(climate["temperature"]), profile["temperature"]),
        "humidity": _band_score(float(climate["humidity"]), profile["humidity"]),
        "rainfall": _band_score(float(climate["rainfall"]), profile["rainfall"]),
    }
    climate_score = round(
        climate_scores["temperature"] * 0.40
        + climate_scores["humidity"] * 0.25
        + climate_scores["rainfall"] * 0.35,
        1,
    )

    # ----- Water component ------------------------------------------------
    water_measured = water is not None
    if water is not None:
        water_score = float(water["score"])
        water_source = "measured_water_assessment"
    else:
        rainfall_score = _band_score(float(climate["rainfall"]), profile["rainfall"])
        # No WaterAssessment means no irrigation *method* is known. Estimate from
        # rainfall and the land's recorded irrigation *source* instead of
        # accidentally comparing source names with drip/sprinkler method keys.
        source_bonus = {
            "borewell": 80.0,
            "open well": 70.0,
            "river": 70.0,
            "canal": 75.0,
            "rainwater": 50.0,
            "farm pond": 60.0,
        }.get(str(land.get("irrigation_source", "")).strip().lower(), 55.0)
        water_score = round(rainfall_score * 0.60 + source_bonus * 0.40, 1)
        water_source = "estimated_from_rainfall_and_irrigation_source"
    water_score = max(0.0, min(100.0, water_score))

    # ----- Geography component -------------------------------------------
    slope = land.get("land_slope")
    slope_supplied = slope is not None
    if slope is None:
        geography_score = 70.0
    elif slope <= 2:
        geography_score = 100.0
    elif slope <= 5:
        geography_score = 85.0
    elif slope <= 10:
        geography_score = 62.0
    elif slope <= 15:
        geography_score = 42.0
    else:
        geography_score = 22.0

    overall = round(
        soil_score * WEIGHTS["soil"]
        + climate_score * WEIGHTS["climate"]
        + water_score * WEIGHTS["water"]
        + geography_score * WEIGHTS["geography"],
        1,
    )
    category = _category(overall)

    limitations: list[dict] = []
    improvements: list[dict] = []

    if soil_score < 65:
        limitations.append(
            {
                "key": "soil",
                "en": "Soil nutrient or pH conditions are outside this crop's comfortable range.",
                "ta": "மண் ஊட்டச்சத்து அல்லது pH இந்தப் பயிருக்கு ஏற்ற வரம்புக்கு வெளியே உள்ளது.",
            }
        )
        improvements.append(
            {
                "key": "soil_fix",
                "en": "Follow a soil-test-based fertiliser plan, correct pH with lime or gypsum only as advised, and add compost. Re-test before the next season.",
                "ta": "மண் பரிசோதனை அடிப்படையிலான உரத் திட்டத்தைப் பின்பற்றவும்; ஆலோசனைப்படி மட்டுமே சுண்ணாம்பு அல்லது ஜிப்சம் இட்டு pH சரிசெய்யவும்; தொழு உரம் சேர்க்கவும். அடுத்த பட்டத்திற்கு முன் மீண்டும் பரிசோதிக்கவும்.",
            }
        )
    if climate_score < 65:
        limitations.append(
            {
                "key": "climate",
                "en": "Temperature, humidity or rainfall is not close to the crop's observed comfortable range.",
                "ta": "வெப்பநிலை, ஈரப்பதம் அல்லது மழைப்பொழிவு இந்தப் பயிருக்கு ஏற்ற வரம்புக்கு அருகில் இல்லை.",
            }
        )
        improvements.append(
            {
                "key": "climate_fix",
                "en": "Adjust the sowing window, use a short-duration variety, or choose a better-matched crop. Protect young plants from heat or heavy rain.",
                "ta": "விதைப்பு காலத்தைச் சரிசெய்யவும், குறுகிய கால இனத்தைப் பயன்படுத்தவும், அல்லது மேலும் பொருந்தும் பயிரைத் தேர்ந்தெடுக்கவும். இளம் செடிகளை வெப்பம் அல்லது கனமழையிலிருந்து பாதுகாக்கவும்.",
            }
        )
    if water_score < 65:
        limitations.append(
            {
                "key": "water",
                "en": "Water availability or irrigation efficiency may not meet this crop's requirement.",
                "ta": "நீர் கிடைப்பது அல்லது பாசனத் திறன் இந்தப் பயிரின் தேவையைப் பூர்த்தி செய்யாமல் இருக்கலாம்.",
            }
        )
        improvements.append(
            {
                "key": "water_fix",
                "en": "Use drip or sprinkler irrigation, mulch the field, harvest rainwater, and plan irrigation around critical crop stages.",
                "ta": "துளி அல்லது தெளிப்பு பாசனம் பயன்படுத்தவும், மண்ணுக்கு மூடி இடவும், மழைநீரைச் சேமிக்கவும், முக்கிய பயிர் நிலைகளுக்கு ஏற்ப பாசனத்தைத் திட்டமிடவும்.",
            }
        )
    if slope_supplied and geography_score < 70:
        limitations.append(
            {
                "key": "slope",
                "en": f"Land slope of {_fmt(float(slope))}° can increase erosion and uneven irrigation.",
                "ta": f"நிலச் சரிவு {_fmt(float(slope))}° ஆக இருப்பதால் மண் அரிப்பும் சீரற்ற பாசனமும் ஏற்படலாம்.",
            }
        )
        improvements.append(
            {
                "key": "slope_fix",
                "en": "Use contour bunding, vegetative strips or terracing, and irrigate slowly to reduce runoff.",
                "ta": "சமவுயர் வரப்புகள், தாவரப் பட்டைகள் அல்லது மொட்டை மாடி அமைத்து, மெதுவாகப் பாசனம் செய்து நீர் ஓட்டத்தைக் குறைக்கவும்.",
            }
        )

    if len(improvements) == 0:
        improvements.append(
            {
                "key": "maintain",
                "en": "The main factors are broadly suitable. Maintain soil testing, balanced fertilisation, timely irrigation and pest scouting.",
                "ta": "முக்கிய காரணிகள் பொதுவாக ஏற்றவை. மண் பரிசோதனை, சமநிலை உரமிடல், தக்க நேரப் பாசனம் மற்றும் பூச்சி கண்காணிப்பைத் தொடரவும்.",
            }
        )

    if water is not None and float(water.get("score", 100)) < 45:
        low_water_note = {
            "en": "Water risk is high for this crop. The crop's general seasonal water need must be matched with a reliable source before planting.",
            "ta": "இந்தப் பயிருக்கு நீர் அபாயம் அதிகம். நடவுக்கு முன் பயிரின் பொதுவான பருவகால நீர் தேவையை நம்பகமான நீர் ஆதாரத்துடன் பொருத்த வேண்டும்.",
        }
    else:
        low_water_note = None

    return {
        "overall_score": overall,
        "category": category,
        "category_label": CATEGORY_LABELS[category],
        "soil_score": soil_score,
        "climate_score": climate_score,
        "water_score": water_score,
        "geography_score": round(geography_score, 1),
        "limitations": limitations,
        "improvements": improvements,
        "water_source": water_source,
        "low_water_note": low_water_note,
        "result_json": {
            "crop": {"key": key, "en": info["en"], "ta": info["ta"]},
            "crop_advice": {
                "season_en": info["season_en"],
                "season_ta": info["season_ta"],
                "water_en": info["water_en"],
                "water_ta": info["water_ta"],
                "general_water_need_mm": info.get("water_mm"),
            },
            "score_breakdown": {
                "soil": soil_score,
                "climate": climate_score,
                "water": water_score,
                "geography": round(geography_score, 1),
                "overall": overall,
            },
            "weights": WEIGHTS,
            "components": {
                "soil_nutrients": {k: round(v, 1) for k, v in soil_nutrients.items()},
                "ph": round(ph_score, 1),
                "climate": {k: round(v, 1) for k, v in climate_scores.items()},
                "water_source": water_source,
                "slope_degrees": slope,
                "slope_supplied": slope_supplied,
            },
            "profile_used": profile,
            "profile_explanation": {
                "en": "Comfortable ranges are the 25th-75th percentile values for this crop in the public training dataset; 10th-90th percentile values receive a lower score.",
                "ta": "வசதியான வரம்புகள் என்பது பொது பயிற்சி தரவில் இந்தப் பயிருக்கான 25-75 சதவீத மதிப்புகள்; 10-90 சதவீத மதிப்புகளுக்குக் குறைவான மதிப்பெண் வழங்கப்படும்.",
            },
            "method": {
                "en": (
                    "Explainable rule-based screening: soil 35%, climate 30%, water 25% and geography 10%. "
                    "Categories: S1 >=80, S2 65-79.9, S3 50-64.9, N <50. It uses crop-specific ranges derived from the "
                    "training dataset plus general water and slope guidance. It is not a validated field suitability model."
                ),
                "ta": (
                    "விளக்கக்கூடிய விதி அடிப்படை மதிப்பீடு: மண் 35%, காலநிலை 30%, நீர் 25%, நில அமைப்பு 10%. "
                    "வகைகள்: S1 >=80, S2 65-79.9, S3 50-64.9, N <50. பயிற்சி தரவிலிருந்து பெறப்பட்ட பயிர் வரம்புகளும் "
                    "பொதுவான நீர் மற்றும் சரிவு வழிகாட்டலும் பயன்படுத்தப்படுகின்றன. இது அளவீட்டு வயல் ஆய்வு அல்ல."
                ),
            },
            "data_sources": [
                {
                    "en": "Crop feature ranges: crop_recommendation.csv (public dataset, 2200 records)",
                    "ta": "பயிர் மதிப்பு வரம்புகள்: crop_recommendation.csv (பொது தரவு, 2200 பதிவுகள்)",
                },
                {
                    "en": "Water need categories: general FAO / ICAR-TNAU crop water guidance, broad ranges only",
                    "ta": "நீர் தேவை வகைகள்: FAO / ICAR-TNAU பொது பயிர் நீர் வழிகாட்டல், பொதுவான வரம்புகள் மட்டும்",
                },
                {
                    "en": "Slope classes: general soil conservation guidance",
                    "ta": "சரிவு வகைகள்: பொது மண் பாதுகாப்பு வழிகாட்டல்",
                },
            ],
            "disclaimer": {
                "en": "This score is a decision-support screening tool, not a scientific guarantee. Confirm with a soil test, local weather data and your agricultural officer.",
                "ta": "இந்த மதிப்பெண் ஒரு முடிவெடுக்கும் உதவி மட்டுமே; அறிவியல் உறுதி அல்ல. மண் பரிசோதனை, உள்ளூர் வானிலை தரவு மற்றும் விவசாய அதிகாரியின் ஆலோசனையுடன் உறுதிப்படுத்தவும்.",
            },
        },
    }
