"""Hybrid AI plant recommendation and suitability engine.

Two transparently separated signals are combined:
  1. Random Forest (22 plants from the public training dataset) class probabilities.
  2. Explainable, crop-specific agronomic suitability rules from the expandable
     plant catalogue (soil pH/N/P/K, temperature, humidity, seasonal rainfall,
     soil texture, water availability, slope, elevation and season).

The Random Forest is a closed-set classifier trained on tightly clustered public
data. Its probability is only allowed to influence ranking when the land's
values are inside the crop's observed training ranges; otherwise it is reported
as informational and agronomic rules decide suitability. Rule-only plants are
always labelled `rule` and never presented as machine-learning predictions.
"""

from __future__ import annotations

from typing import Any

from .ml import ModelUnavailable, model_metadata, predict_probabilities
from .plant_catalog import SEASON_LABELS, WATER_NEED_LABELS, category_label, to_catalog_entry

# Weights of the agronomic rule-based suitability score (sum = 1.00).
WEIGHTS = {
    "ph": 0.13,
    "temperature": 0.17,
    "humidity": 0.07,
    "rainfall": 0.09,
    "nutrients": 0.15,
    "soil_type": 0.08,
    "water": 0.15,
    "slope": 0.04,
    "elevation": 0.04,
    "season": 0.08,
}

MIN_SUITABLE_SCORE = 74.0
CRITICAL_COMPONENTS = ("ph", "temperature", "nutrients", "water", "soil_type", "season")
CRITICAL_MINIMUM = 62.0

SOURCE_WATER_CAPABILITY = {
    "borewell": 86.0,
    "open well": 82.0,
    "openwell": 82.0,
    "river": 90.0,
    "canal": 92.0,
    "rainwater": 48.0,
    "rain water": 48.0,
    "farm pond": 72.0,
    "farmpond": 72.0,
}

WATER_NEED_THRESHOLD = {"low": 42.0, "moderate": 58.0, "high": 74.0, "very_high": 90.0}

# Approximate Tamil Nadu season key -> compatible season code families.
SEASON_KEY_MAP = {
    "sornavari": {"sornavari", "kharif", "zaid"},
    "chithirai": {"sornavari", "kharif", "zaid"},
    "kar": {"kar", "kharif"},
    "samba": {"samba", "kharif", "rabi"},
    "navarai": {"navarai", "rabi", "zaid"},
    "kharif": {"kharif", "sornavari", "kar", "samba"},
    "rabi": {"rabi", "navarai", "samba"},
    "zaid": {"zaid", "sornavari", "navarai"},
    "summer": {"zaid", "sornavari", "navarai"},
    "winter": {"rabi", "navarai"},
    "perennial": {"perennial", "year_round"},
}


def _range_score(value: float, bounds: list[float]) -> float:
    """Smooth agronomic band score: 100 in optimum, 60 at absolute limits, decays outside."""
    lo, opt_lo, opt_hi, hi = [float(v) for v in bounds]
    if opt_lo <= value <= opt_hi:
        return 100.0
    if lo <= value < opt_lo:
        return 60.0 + 40.0 * (value - lo) / max(opt_lo - lo, 1e-6)
    if opt_hi < value <= hi:
        return 60.0 + 40.0 * (hi - value) / max(hi - opt_hi, 1e-6)
    span = max((opt_lo - lo), (hi - opt_hi), 1.0)
    distance = (lo - value) if value < lo else (value - hi)
    return max(0.0, 60.0 - (distance / span) * 80.0)


def _fmt(value: float) -> str:
    return f"{value:g}"


def _soil_type_match(land_soil: str, accepted: list[str]) -> float:
    if not accepted:
        return 75.0
    soil = str(land_soil or "").strip().lower()
    accepted_lower = [str(item).lower() for item in accepted]
    if soil in accepted_lower:
        return 100.0
    loam_like = {"red loam", "sandy loam", "clay loam", "alluvial"}
    if soil in loam_like and any(item in loam_like for item in accepted_lower):
        return 64.0
    return 20.0


def _season_score(season: str | None, codes: list[str]) -> tuple[float, bool]:
    """Return (score, matched). Neutral 75 when the season is unknown."""
    if not season or not codes:
        return 75.0, False
    key = str(season).strip().lower()
    compatible = SEASON_KEY_MAP.get(key, {key})
    matched = bool(compatible.intersection({str(c).lower() for c in codes}))
    return (100.0 if matched else 30.0), matched


def _water_context(context: dict[str, Any]) -> tuple[float, str]:
    water = context.get("water")
    if water is not None and water.get("score") is not None:
        return max(0.0, min(100.0, float(water["score"]))), "measured_water_assessment"
    source = str(context.get("land", {}).get("irrigation_source") or "").strip().lower()
    base = SOURCE_WATER_CAPABILITY.get(source, 55.0)
    rainfall = context.get("climate", {}).get("rainfall")
    if rainfall is not None and float(rainfall) >= 100:
        # Seasonal rainfall above 100 mm contributes modest supplemental supply.
        base = min(95.0, base + min(15.0, float(rainfall) / 80.0))
    return round(base, 1), "estimated_from_irrigation_source"


def _water_score(supply: float, water_need: str, irrigation_source: str | None) -> float:
    threshold = WATER_NEED_THRESHOLD.get(water_need, 58.0)
    comfortable = threshold + 10.0
    if supply >= comfortable:
        return 100.0
    score = 100.0 - (comfortable - supply) * 2.0
    if water_need in ("high", "very_high") and str(irrigation_source or "").strip().lower() in ("rainwater", "rain water"):
        score = min(score, 35.0)
    return max(0.0, min(100.0, score))


def _factor_texts(
    key: str,
    plant: Any,
    value: Any,
    limitation: bool,
    lang: str,
) -> dict[str, str]:
    """Bilingual, data-grounded explanation for one suitability component."""
    is_en = lang == "en"
    bounds = None
    if key == "ph" and value is not None:
        bounds = plant.ph
        label_en, label_ta = "Soil pH", "மண் pH"
        val = _fmt(value)
    elif key == "temperature" and value is not None:
        bounds = plant.temp_c
        label_en, label_ta = "Temperature", "வெப்பநிலை"
        val = f"{_fmt(value)}°C"
    elif key == "humidity" and value is not None:
        bounds = plant.humidity_pct
        label_en, label_ta = "Humidity", "ஈரப்பதம்"
        val = f"{_fmt(value)}%"
    elif key == "rainfall" and value is not None:
        bounds = plant.rainfall_mm
        label_en, label_ta = "Seasonal rainfall", "பருவகால மழைப்பொழிவு"
        val = f"{_fmt(value)} mm"
    elif key == "nutrients" and isinstance(value, dict):
        parts_en, parts_ta = [], []
        for code in ("N", "P", "K"):
            if code in value and value[code] is not None:
                band = plant.nutrients.get(code)
                if not band:
                    continue
                if limitation and not (band[1] <= value[code] <= band[2]):
                    parts_en.append(f"{code} {_fmt(value[code])} vs preferred {_fmt(band[1])}–{_fmt(band[2])}")
                    parts_ta.append(f"{code} {_fmt(value[code])} / விரும்பியது {_fmt(band[1])}–{_fmt(band[2])}")
                elif not limitation and band[1] <= value[code] <= band[2]:
                    parts_en.append(f"{code} {_fmt(value[code])}")
                    parts_ta.append(f"{code} {_fmt(value[code])}")
        if not parts_en:
            return {"en": "", "ta": ""}
        if limitation:
            return {
                "en": "Soil nutrients outside preferred range (" + "; ".join(parts_en) + ")",
                "ta": "மண் ஊட்டச்சத்து விரும்பிய வரம்புக்கு வெளியே (" + "; ".join(parts_ta) + ")",
            }
        return {
            "en": "Soil N/P/K in the preferred range (" + ", ".join(parts_en) + ")",
            "ta": "மண் N/P/K விரும்பிய வரம்பில் (" + ", ".join(parts_ta) + ")",
        }
    elif key == "soil_type":
        if limitation:
            return {
                "en": f"Soil type '{value}' is not listed among preferred soils ({', '.join(plant.soil_types)})",
                "ta": f"'{value}' மண் வகை விரும்பிய மண் வகைகளில் இல்லை ({', '.join(plant.soil_types)})",
            }
        return {
            "en": f"Soil type '{value}' suits this plant",
            "ta": f"'{value}' மண் வகை இந்தத் தாவரத்திற்கு ஏற்றது",
        }
    elif key == "water":
        need = WATER_NEED_LABELS.get(plant.water_need, {}).get("en" if is_en else "ta", plant.water_need)
        if limitation:
            return {
                "en": f"Water supply is below this plant's {need.lower()} water requirement",
                "ta": f"நீர் வழங்கல் இந்தத் தாவரத்தின் {need} நீர் தேவையைப் பூர்த்தி செய்யாமல் இருக்கலாம்",
            }
        return {
            "en": f"Water availability matches the plant's {need.lower()} requirement",
            "ta": f"நீர் கிடைப்பது இந்தத் தாவரத்தின் {need} தேவைக்கு ஏற்றது",
        }
    elif key == "slope":
        if limitation:
            return {
                "en": f"Land slope {_fmt(value)}° exceeds the preferred maximum {_fmt(plant.slope_max_deg)}°",
                "ta": f"நிலச் சரிவு {_fmt(value)}° அனுமதிக்கப்பட்ட அதிகபட்ச {_fmt(plant.slope_max_deg)}° ஐ விட அதிகம்",
            }
        return {"en": "Land slope is manageable", "ta": "நிலச் சரிவு ஏற்ற அளவில் உள்ளது"}
    elif key == "elevation" and value is not None:
        bounds = plant.elevation_m
        label_en, label_ta = "Elevation", "உயரம்"
        val = f"{_fmt(value)} m"
    elif key == "season" and value is not None:
        if limitation:
            return {
                "en": f"Growing season '{value}' is outside this plant's window ({plant.season_en})",
                "ta": f"பட்டம் '{value}' இந்தத் தாவரத்தின் காலத்திற்கு வெளியே உள்ளது ({plant.season_ta})",
            }
        return {
            "en": f"Growing season '{value}' matches this plant's window ({plant.season_en})",
            "ta": f"பட்டம் '{value}' இந்தத் தாவரத்தின் காலத்துடன் பொருந்துகிறது ({plant.season_ta})",
        }
    else:
        return {"en": "", "ta": ""}

    if not bounds:
        return {"en": "", "ta": ""}
    low, high = _fmt(bounds[1]), _fmt(bounds[2])
    unit = "°C" if key == "temperature" else ("%" if key == "humidity" else (" mm" if key == "rainfall" else ""))
    suffix = "" if key == "ph" else unit
    if limitation:
        return {
            "en": f"{label_en} {val} is outside the preferred {low}–{high}{suffix} range",
            "ta": f"{label_ta} {val} விரும்பிய {low}–{high}{suffix} வரம்புக்கு வெளியே உள்ளது",
        }
    return {
        "en": f"{label_en} {val} is within the preferred {low}–{high}{suffix} range",
        "ta": f"{label_ta} {val} விரும்பிய {low}–{high}{suffix} வரம்பில் உள்ளது",
    }


def _ml_in_distribution(features: dict[str, float], profile: dict[str, Any]) -> bool:
    """Check whether a land's values are close to the crop's training distribution."""
    outside = 0
    for name, p10, p90 in (
        ("N", profile["N"]["p10"], profile["N"]["p90"]),
        ("P", profile["P"]["p10"], profile["P"]["p90"]),
        ("K", profile["K"]["p10"], profile["K"]["p90"]),
        ("temperature", profile["temperature"]["p10"], profile["temperature"]["p90"]),
        ("humidity", profile["humidity"]["p10"], profile["humidity"]["p90"]),
        ("ph", profile["ph"]["p10"], profile["ph"]["p90"]),
        ("rainfall", profile["rainfall"]["p10"], profile["rainfall"]["p90"]),
    ):
        value = float(features.get(name, 0))
        tolerance = max((p90 - p10) * 0.15, 1.0)
        if value < p10 - tolerance or value > p90 + tolerance:
            outside += 1
    # Rainfall in the public dataset is a seasonal total (roughly 20-300 mm).
    # A 7-day weather total (<20 mm) is not comparable and must not be treated as in-distribution.
    seasonal_rainfall = 20.0 <= float(features.get("rainfall", 0)) <= 350.0
    return outside <= 2 and seasonal_rainfall


def assess_plant(
    plant: Any,
    context: dict[str, Any],
    ml_probabilities: dict[str, float] | None = None,
    crop_profiles: dict[str, Any] | None = None,
) -> dict[str, Any]:
    """Compute a transparent suitability assessment for one plant."""
    soil = context["soil"]
    climate = context["climate"]
    land = context["land"]
    features = context["features"]

    ph = float(soil["ph"])
    temperature = float(climate["temperature"])
    humidity = float(climate["humidity"])
    rainfall = float(climate["rainfall"])
    rainfall_seasonal = rainfall >= 100.0

    scores: dict[str, float] = {}
    detail: dict[str, Any] = {}

    scores["ph"] = _range_score(ph, plant.ph)
    detail["ph"] = ph
    scores["temperature"] = _range_score(temperature, plant.temp_c)
    detail["temperature"] = temperature
    scores["humidity"] = _range_score(humidity, plant.humidity_pct)
    detail["humidity"] = humidity
    if rainfall_seasonal:
        scores["rainfall"] = _range_score(rainfall, plant.rainfall_mm)
        detail["rainfall"] = rainfall
    else:
        # 7-day rainfall or near-zero dry spell is not a seasonal total; do not
        # pretend it is. Water supply is evaluated from the water/irrigation data.
        scores["rainfall"] = None
        detail["rainfall"] = rainfall

    nutrient_values = {
        "N": float(soil["nitrogen"]),
        "P": float(soil["phosphorus"]),
        "K": float(soil["potassium"]),
    }
    nutrient_scores = {
        code: _range_score(value, plant.nutrients[code])
        for code, value in nutrient_values.items()
        if code in plant.nutrients
    }
    scores["nutrients"] = sum(nutrient_scores.values()) / max(len(nutrient_scores), 1)
    detail["nutrients"] = nutrient_values

    land_soil = str(land.get("soil_type") or "")
    scores["soil_type"] = _soil_type_match(land_soil, plant.soil_types or [])
    detail["soil_type"] = land_soil

    supply, water_source = _water_context(context)
    scores["water"] = _water_score(supply, plant.water_need, land.get("irrigation_source"))
    detail["water"] = supply

    slope = land.get("land_slope")
    if slope is not None:
        slope_val = float(slope)
        scores["slope"] = 100.0 if slope_val <= min(float(plant.slope_max_deg), 3.0) else max(
            0.0, 100.0 - (slope_val - min(float(plant.slope_max_deg), 3.0)) * 8.0
        )
        detail["slope"] = slope_val
    else:
        scores["slope"] = 75.0
        detail["slope"] = None

    elevation = land.get("elevation")
    if elevation is not None:
        scores["elevation"] = _range_score(float(elevation), plant.elevation_m)
        detail["elevation"] = float(elevation)
    else:
        scores["elevation"] = 75.0
        detail["elevation"] = None

    season = climate.get("season")
    season_component, season_matched = _season_score(season, plant.season_codes or [])
    scores["season"] = season_component
    detail["season"] = season

    active_weights = {k: w for k, w in WEIGHTS.items() if scores.get(k) is not None}
    total_weight = sum(active_weights.values())
    rule_score = round(sum(scores[k] * w for k, w in active_weights.items()) / total_weight, 1)

    strengths: list[dict[str, str]] = []
    limitations: list[dict[str, str]] = []
    for key in active_weights:
        value = scores[key]
        if key == "rainfall" and value is None:
            continue
        if value >= 88.0:
            text = _factor_texts(key, plant, detail.get(key), False, "en")
            text_ta = _factor_texts(key, plant, detail.get(key), False, "ta")
            if text["en"]:
                strengths.append({"key": key, "en": text["en"], "ta": text_ta["ta"], "score": round(value, 1)})
        elif value < 70.0:
            text = _factor_texts(key, plant, detail.get(key), True, "en")
            text_ta = _factor_texts(key, plant, detail.get(key), True, "ta")
            if text["en"]:
                limitations.append({"key": key, "en": text["en"], "ta": text_ta["ta"], "score": round(value, 1)})

    strengths.sort(key=lambda item: item["score"], reverse=True)
    limitations.sort(key=lambda item: item["score"])

    ml_prob = ml_probabilities.get(plant.plant_key) if ml_probabilities else None
    in_distribution = False
    ml_used = False
    rank_score = rule_score
    if plant.ml_supported and ml_prob is not None and crop_profiles and plant.plant_key in crop_profiles:
        in_distribution = _ml_in_distribution(features, crop_profiles[plant.plant_key])
        ml_used = in_distribution and ml_prob >= 0.05
        if ml_used:
            # In-distribution ML evidence is an additive, capped ranking boost on top
            # of the agronomic score; the displayed suitability score stays rule-based.
            rank_score = round(min(100.0, rule_score + min(12.0, ml_prob * 20.0)), 1)

    ml_note_en = ""
    ml_note_ta = ""
    if plant.ml_supported and ml_prob is not None:
        if ml_used:
            ml_note_en = f"Random Forest class probability {ml_prob * 100:.1f}% (within training range)."
            ml_note_ta = f"Random Forest வகைப்பாட்டு நிகழ்தகவு {ml_prob * 100:.1f}% (பயிற்சி வரம்புக்குள்)."
        else:
            ml_note_en = (
                f"Random Forest probability {ml_prob * 100:.1f}% is informational only: "
                "land values fall outside this crop's training distribution, so agronomic rules decided suitability."
            )
            ml_note_ta = (
                f"Random Forest நிகழ்தகவு {ml_prob * 100:.1f}% குறிப்புக்காக மட்டும்: "
                "நில மதிப்புகள் பயிற்சி வரம்புக்கு வெளியே உள்ளதால் விவசாய விதிகள் தகுதியைத் தீர்மானித்தன."
            )

    reason_bits_en = [item["en"] for item in strengths[:3]]
    reason_bits_ta = [item["ta"] for item in strengths[:3]]
    if not reason_bits_en:
        reason_bits_en = ["Agronomic indicators are broadly within acceptable bounds"]
        reason_bits_ta = ["விவசாயக் குறிகாட்டிகள் பொதுவாக ஏற்ற வரம்பில் உள்ளன"]
    reason_en = "Suitable: " + "; ".join(reason_bits_en) + "."
    reason_ta = "ஏற்ற காரணம்: " + "; ".join(reason_bits_ta) + "."
    if ml_note_en:
        reason_en += " " + ml_note_en
        reason_ta += " " + ml_note_ta

    category = "S1" if rule_score >= 86 else "S2" if rule_score >= 79 else "S3" if rule_score >= MIN_SUITABLE_SCORE else "N"
    critical_pass = all(
        scores[k] is None or scores[k] >= CRITICAL_MINIMUM for k in CRITICAL_COMPONENTS
    )
    is_suitable = critical_pass and rule_score >= MIN_SUITABLE_SCORE

    entry = to_catalog_entry(plant)
    entry.update(
        {
            "suitability_score": rule_score,
            "rank_score": rank_score,
            "suitability_category": category,
            "is_suitable": is_suitable,
            "method": "ml+rule" if ml_used else "rule",
            "method_label_en": "Random Forest + agronomic rules" if ml_used else "Agronomic rules (not ML)",
            "method_label_ta": "Random Forest + விவசாய விதிகள்" if ml_used else "விவசாய விதிகள் (ML அல்ல)",
            "ml_supported": bool(plant.ml_supported),
            "ml_probability_percent": round(ml_prob * 100.0, 1) if ml_prob is not None else None,
            "ml_in_distribution": in_distribution,
            "ml_used_in_ranking": ml_used,
            "reason_en": reason_en,
            "reason_ta": reason_ta,
            "limiting_factors": limitations[:4],
            "component_scores": {k: round(v, 1) for k, v in scores.items() if v is not None},
            "water_supply_score": round(supply, 1),
            "water_source": water_source,
            "rainfall_period_note": (
                None if rainfall_seasonal else {
                    "en": "Recorded rainfall is below 100 mm and treated as a short-period total (not seasonal). Water supply was assessed from irrigation/water data.",
                    "ta": "பதிவு செய்யப்பட்ட மழை 100 mm-க்குக் குறைவு; இது குறுகிய கால அளவாகக் கருதப்பட்டது (பருவகால அளவு அல்ல). நீர் வசதி பாசனத் தரவிலிருந்து மதிப்பிடப்பட்டது.",
                }
            ),
            "data_source_en": plant.data_source_en,
            "data_source_ta": plant.data_source_ta,
        }
    )
    return entry


def recommend_plants(
    plants: list[Any],
    context: dict[str, Any],
    top_n: int = 10,
    category_cap: int = 3,
) -> dict[str, Any]:
    """Return up to `top_n` genuinely suitable plants with full transparency."""
    try:
        probabilities = predict_probabilities(context["features"])
        metadata = model_metadata()
        crop_profiles = metadata.get("crop_profiles", {})
        model_available = True
    except (ModelUnavailable, ValueError):
        probabilities = {}
        crop_profiles = {}
        model_available = False

    assessed = [assess_plant(plant, context, probabilities, crop_profiles) for plant in plants]
    suitable = [item for item in assessed if item["is_suitable"]]
    suitable.sort(key=lambda item: (item["rank_score"], item["suitability_score"], item["name_en"]), reverse=True)

    # Encourage category diversity without inventing matches.
    selected: list[dict[str, Any]] = []
    used_per_category: dict[str, int] = {}
    for item in suitable:
        category = item["category"]
        if used_per_category.get(category, 0) < category_cap:
            selected.append(item)
            used_per_category[category] = used_per_category.get(category, 0) + 1
        if len(selected) >= top_n:
            break
    if len(selected) < top_n:
        seen = {item["plant_key"] for item in selected}
        for item in suitable:
            if item["plant_key"] not in seen:
                selected.append(item)
                seen.add(item["plant_key"])
            if len(selected) >= top_n:
                break

    ml_selected = sum(1 for item in selected if item["method"] == "ml+rule")
    rule_selected = len(selected) - ml_selected

    return {
        "plants": selected,
        "total_catalog_plants": len(plants),
        "total_suitable_plants": len(suitable),
        "ml_supported_catalog_plants": sum(1 for p in plants if p.ml_supported),
        "rule_based_catalog_plants": sum(1 for p in plants if not p.ml_supported),
        "ml_selected": ml_selected,
        "rule_selected": rule_selected,
        "model_available": model_available,
        "season": context["climate"].get("season"),
        "rainfall_period_note": selected[0]["rainfall_period_note"] if selected else None,
        "method_en": (
            "Hybrid screening: agronomic rules based on TNAU/ICAR/FAO general ranges for every plant; "
            "for the 22 plants in the trained Random Forest dataset, class probability refines ranking "
            "only when the land is inside the crop's training distribution. Rule-only results are never "
            "labelled as ML predictions."
        ),
        "method_ta": (
            "கலப்பு மதிப்பீடு: ஒவ்வொரு தாவரத்திற்கும் TNAU/ICAR/FAO பொதுவான விவசாய வரம்புகள் அடிப்படையிலான விதிகள்; "
            "Random Forest பயிற்சி தரவில் உள்ள 22 பயிர்களுக்கு, நில மதிப்புகள் பயிற்சி வரம்புக்குள் இருந்தால் மட்டுமே "
            "வகைப்பாட்டு நிகழ்தகவு வரிசையைச் சரிசெய்யும். விதி அடிப்படை முடிவுகள் ML கணிப்பு எனக் கூறப்படாது."
        ),
        "disclaimer_en": (
            "These are screening recommendations, not a guarantee of yield. Confirm with a recent soil test, "
            "seasonal rainfall/irrigation plan and your local agricultural officer before investing."
        ),
        "disclaimer_ta": (
            "இவை திரையிடல் பரிந்துரைகள்; விளைச்சலுக்கான உறுதி அல்ல. முதலீட்டுக்கு முன் சமீபத்திய மண் பரிசோதனை, "
            "பருவகால மழை/பாசனத் திட்டம் மற்றும் உள்ளூர் விவசாய அதிகாரியின் ஆலோசனையைப் பெறுங்கள்."
        ),
    }
