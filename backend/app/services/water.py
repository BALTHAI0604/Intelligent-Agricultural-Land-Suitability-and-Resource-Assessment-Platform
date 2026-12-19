"""Rule-based water resource assessment."""

from __future__ import annotations


SOURCE_RELIABILITY = {
    "borewell": 0.65,
    "open well": 0.70,
    "openwell": 0.70,
    "river": 0.80,
    "canal": 0.85,
    "rainwater": 0.40,
    "rain water": 0.40,
    "farm pond": 0.70,
    "farmpond": 0.70,
}

METHOD_EFFICIENCY = {
    "drip": 95.0,
    "sprinkler": 82.0,
    "flood": 58.0,
    "rainfed": 38.0,
    "unknown": 55.0,
}

AVAILABILITY_SCORE = {"abundant": 92.0, "adequate": 76.0, "limited": 50.0, "scarce": 22.0}


def assess_water(
    water_availability: str,
    irrigation_source: str,
    rainfall: float,
    soil_moisture: float,
    irrigation_method: str | None,
    water_quantity_liters: float | None,
) -> dict:
    source_key = irrigation_source.strip().lower()
    reliability = SOURCE_RELIABILITY.get(source_key, 0.55)
    method_key = (irrigation_method or "unknown").strip().lower()
    efficiency = METHOD_EFFICIENCY.get(method_key, 55.0)
    availability = AVAILABILITY_SCORE.get(water_availability, 45.0)

    rainfall_adjustment = 0.0
    if rainfall < 300:
        rainfall_adjustment = -12.0
    elif rainfall < 600:
        rainfall_adjustment = -3.0
    elif rainfall <= 1600:
        rainfall_adjustment = 6.0

    moisture_adjustment = 0.0
    if soil_moisture < 20:
        moisture_adjustment = -10.0
    elif soil_moisture <= 40:
        moisture_adjustment = 3.0
    elif soil_moisture > 75:
        moisture_adjustment = -6.0

    score = availability * 0.45 + reliability * 100 * 0.25 + efficiency * 0.20
    score += rainfall_adjustment + moisture_adjustment
    score = round(max(0.0, min(100.0, score)), 1)

    if score >= 70:
        risk = "low"
    elif score >= 45:
        risk = "moderate"
    else:
        risk = "high"

    findings: list[dict] = []
    suggestions: list[dict] = []

    if water_availability in ("limited", "scarce"):
        findings.append(
            {
                "en": "Water availability is limited for a full irrigated crop.",
                "ta": "முழு பாசனப் பயிருக்கு நீர் கிடைப்பது குறைவாக உள்ளது.",
            }
        )
        suggestions.append(
            {
                "en": "Prioritise low-water crops and life-saving irrigation at critical growth stages. Do not expand the irrigated area beyond the reliable supply.",
                "ta": "குறைந்த நீர் தேவையுள்ள பயிர்களுக்கு முன்னுரிமை கொடுக்கவும்; முக்கிய வளர்ச்சி நிலைகளில் உயிர் காப்பு பாசனம் செய்யவும். நம்பகமான நீர் அளவைத் தாண்டி பாசனப் பரப்பை விரிவாக்க வேண்டாம்.",
            }
        )
    if source_key in ("rainwater", "rain water") or method_key == "rainfed":
        findings.append(
            {
                "en": "The system depends mainly on rainfall, so yields are exposed to dry spells.",
                "ta": "இந்த அமைப்பு முக்கியமாக மழையைச் சார்ந்துள்ளது; வறட்சிக் காலங்களில் விளைச்சல் பாதிக்கப்படலாம்.",
            }
        )
        suggestions.append(
            {
                "en": "Create a farm pond or recharge pit where feasible, and keep a drought contingency crop plan.",
                "ta": "சாத்தியமான இடங்களில் பண்ணைக் குட்டை அல்லது நீர் ஊட்டக் குழி அமைக்கவும்; வறட்சிக்கான மாற்றுப் பயிர் திட்டத்தை வைத்திருங்கள்.",
            }
        )
    if method_key == "flood":
        findings.append(
            {
                "en": "Flood irrigation is the least efficient method and can waste water and leach nutrients.",
                "ta": "வெள்ளப் பாசனம் குறைந்த திறன் முறை; நீரை வீணாக்கி ஊட்டச்சத்துகளை அடித்துச் செல்லலாம்.",
            }
        )
        suggestions.append(
            {
                "en": "Convert to drip or sprinkler where practical. Drip typically saves water and allows small, frequent irrigation.",
                "ta": "சாத்தியமானால் துளி அல்லது தெளிப்பு பாசனத்திற்கு மாறவும். துளி பாசனம் நீரைச் சேமித்து சிறிய அளவில் அடிக்கடி பாசனம் செய்ய உதவும்.",
            }
        )
    if soil_moisture < 20:
        suggestions.append(
            {
                "en": "Soil moisture is low. Add mulch to reduce evaporation and check soil moisture before each irrigation.",
                "ta": "மண் ஈரப்பதம் குறைவு. நீராவியைக் குறைக்க மூடி இடவும்; ஒவ்வொரு பாசனத்திற்கும் முன் மண் ஈரப்பதத்தைச் சரிபார்க்கவும்.",
            }
        )
    if rainfall < 300:
        findings.append(
            {
                "en": "Recent rainfall is below 300 mm, so irrigation demand is likely to be high.",
                "ta": "சமீபத்திய மழைப்பொழிவு 300 mm-க்குக் கீழ் உள்ளது; பாசனத் தேவை அதிகமாக இருக்கலாம்.",
            }
        )
        suggestions.append(
            {
                "en": "Harvest rooftop and field runoff into a lined pond or recharge structure, and schedule irrigation early in the day.",
                "ta": "கூரை மற்றும் வயல் மழைநீரை குட்டை அல்லது நீர் ஊட்டக் கட்டமைப்பில் சேமிக்கவும்; அதிகாலையில் பாசனம் செய்யவும்.",
            }
        )

    if not suggestions:
        suggestions.append(
            {
                "en": "Water supply looks adequate for a normal season. Continue checking the source, pump and distribution lines before the season starts.",
                "ta": "சாதாரண பட்டத்திற்கு நீர் வசதி போதுமானதாகத் தெரிகிறது. பட்டம் தொடங்கும் முன் நீர் ஆதாரம், பம்ப் மற்றும் குழாய்களைச் சரிபார்க்கவும்.",
            }
        )

    quantity_note = None
    if water_quantity_liters is not None:
        quantity_note = {
            "en": (
                "You entered an available water quantity. It is recorded for reference but has not been converted into an "
                "irrigation schedule, because crop water use depends on soil, weather, crop stage and application efficiency. "
                "Ask your agricultural officer or use a local irrigation calculator for a field-specific plan."
            ),
            "ta": (
                "நீங்கள் கிடைக்கும் நீர் அளவை உள்ளிட்டுள்ளீர்கள். இது குறிப்புக்காகப் பதிவு செய்யப்பட்டுள்ளது; "
                "மண், வானிலை, பயிர் நிலை மற்றும் பாசனத் திறன் ஆகியவற்றைப் பொறுத்து நீர் பயன்பாடு மாறுவதால் "
                "இது நேரடியாக பாசன அட்டவணையாக மாற்றப்படவில்லை. வயலுக்கு ஏற்ற திட்டத்திற்கு விவசாய அதிகாரியை அணுகவும்."
            ),
        }

    return {
        "score": score,
        "risk_level": risk,
        "risk_label": {
            "low": {"en": "Low water-shortage risk", "ta": "நீர் பற்றாக்குறை அபாயம் குறைவு"},
            "moderate": {"en": "Moderate water-shortage risk", "ta": "நீர் பற்றாக்குறை அபாயம் மிதம்"},
            "high": {"en": "High water-shortage risk", "ta": "நீர் பற்றாக்குறை அபாயம் அதிகம்"},
        }[risk],
        "availability_label": {
            "abundant": {"en": "Abundant", "ta": "மிக அதிகம்"},
            "adequate": {"en": "Adequate", "ta": "போதுமானது"},
            "limited": {"en": "Limited", "ta": "குறைவு"},
            "scarce": {"en": "Scarce", "ta": "மிகக் குறைவு"},
        }.get(water_availability, {"en": water_availability, "ta": water_availability}),
        "components": {
            "source_reliability": round(reliability * 100, 1),
            "irrigation_efficiency": efficiency,
            "rainfall_adjustment": rainfall_adjustment,
            "soil_moisture_adjustment": moisture_adjustment,
        },
        "findings": findings,
        "suggestions": suggestions,
        "quantity_note": quantity_note,
        "method": {
            "en": (
                "Rule-based index combining water availability (45%), source reliability (25%) and irrigation method "
                "efficiency (20%), with adjustments for rainfall and soil moisture. These are planning indicators, "
                "not measured water-balance calculations."
            ),
            "ta": (
                "நீர் கிடைக்கும் அளவு (45%), நீர் ஆதார நம்பகத்தன்மை (25%), பாசன முறை திறன் (20%) ஆகியவற்றை "
                "இணைத்து மழை மற்றும் மண் ஈரப்பதத்திற்கு ஏற்ப சரிசெய்யப்பட்ட விதி அடிப்படை குறியீடு. "
                "இவை திட்டமிடல் குறிகாட்டிகள்; அளவிடப்பட்ட நீர் இருப்பு கணக்கு அல்ல."
            ),
        },
        "disclaimer": {
            "en": "No exact irrigation quantity is recommended without field-specific soil, crop-stage and efficiency data.",
            "ta": "வயலுக்கு ஏற்ற மண், பயிர் நிலை மற்றும் பாசனத் திறன் தரவு இல்லாமல் துல்லியமான பாசன அளவு பரிந்துரைக்கப்படவில்லை.",
        },
    }
