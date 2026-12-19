"""Rule-based soil fertility analysis.

Thresholds are common soil-test interpretation bands for N, P, K, pH and
organic carbon. They are general guidance, not a laboratory report.
N, P and K are interpreted as kg/ha as supplied by soil testing labs.
"""

from __future__ import annotations


def _nutrient_level(value: float, low: float, high: float) -> str:
    if value < low:
        return "low"
    if value <= high:
        return "medium"
    return "high"


def _nutrient_score(level: str) -> float:
    return {"low": 30.0, "medium": 65.0, "high": 90.0}[level]


def assess_soil(
    nitrogen: float,
    phosphorus: float,
    potassium: float,
    ph: float,
    moisture: float,
    soil_type: str,
    organic_carbon: float | None,
) -> dict:
    n_level = _nutrient_level(nitrogen, 280, 560)
    p_level = _nutrient_level(phosphorus, 10, 25)
    k_level = _nutrient_level(potassium, 110, 280)

    if ph < 6.0:
        ph_level = "acidic"
        ph_score = max(20.0, 100.0 - (6.0 - ph) * 45.0)
    elif ph <= 7.5:
        ph_level = "ideal"
        ph_score = 100.0
    else:
        ph_level = "alkaline"
        ph_score = max(20.0, 100.0 - (ph - 7.5) * 40.0)

    if moisture < 20:
        moisture_level = "dry"
        moisture_score = 40.0
    elif moisture <= 40:
        moisture_level = "moderate"
        moisture_score = 80.0
    elif moisture <= 70:
        moisture_level = "moist"
        moisture_score = 90.0
    else:
        moisture_level = "very_wet"
        moisture_score = 45.0

    oc_level: str | None = None
    oc_score: float | None = None
    if organic_carbon is not None:
        if organic_carbon < 0.5:
            oc_level = "low"
        elif organic_carbon <= 0.75:
            oc_level = "medium"
        else:
            oc_level = "high"
        oc_score = {"low": 35.0, "medium": 65.0, "high": 90.0}[oc_level]

    weighted = [
        (_nutrient_score(n_level), 0.20),
        (_nutrient_score(p_level), 0.20),
        (_nutrient_score(k_level), 0.20),
        (ph_score, 0.15),
        (moisture_score, 0.10),
    ]
    if oc_score is not None:
        weighted.append((oc_score, 0.15))

    total_weight = sum(w for _, w in weighted)
    fertility_score = round(sum(s * w for s, w in weighted) / total_weight, 1)

    if fertility_score >= 75:
        fertility_class = "high"
    elif fertility_score >= 50:
        fertility_class = "moderate"
    else:
        fertility_class = "low"

    deficiencies: list[dict] = []
    suggestions: list[dict] = []

    nutrient_meta = {
        "nitrogen": {
            "level": n_level,
            "score": _nutrient_score(n_level),
            "unit": "kg/ha",
            "en": {"low": "Low nitrogen", "medium": "Medium nitrogen", "high": "High nitrogen"}[n_level],
            "ta": {"low": "தழைச்சத்து குறைவு", "medium": "தழைச்சத்து மிதமான அளவு", "high": "தழைச்சத்து அதிக அளவு"}[n_level],
        },
        "phosphorus": {
            "level": p_level,
            "score": _nutrient_score(p_level),
            "unit": "kg/ha",
            "en": {"low": "Low phosphorus", "medium": "Medium phosphorus", "high": "High phosphorus"}[p_level],
            "ta": {"low": "மணிச்சத்து குறைவு", "medium": "மணிச்சத்து மிதமான அளவு", "high": "மணிச்சத்து அதிக அளவு"}[p_level],
        },
        "potassium": {
            "level": k_level,
            "score": _nutrient_score(k_level),
            "unit": "kg/ha",
            "en": {"low": "Low potassium", "medium": "Medium potassium", "high": "High potassium"}[k_level],
            "ta": {"low": "சாம்பல் சத்து குறைவு", "medium": "சாம்பல் சத்து மிதமான அளவு", "high": "சாம்பல் சத்து அதிக அளவு"}[k_level],
        },
    }

    if n_level == "low":
        deficiencies.append({"key": "N", "en": "Nitrogen is low", "ta": "தழைச்சத்து குறைவாக உள்ளது"})
        suggestions.append(
            {
                "en": "Add well-decomposed farmyard manure or green manure. Split nitrogen fertiliser doses instead of applying all at once.",
                "ta": "நன்கு மக்கிய தொழு உரம் அல்லது பசுந்தாள் உரம் சேர்க்கவும். தழைச்சத்து உரத்தை ஒரே முறையில் இல்லாமல் பிரித்துக் கொடுக்கவும்.",
            }
        )
    if p_level == "low":
        deficiencies.append({"key": "P", "en": "Phosphorus is low", "ta": "மணிச்சத்து குறைவாக உள்ளது"})
        suggestions.append(
            {
                "en": "Apply phosphorus at sowing based on a soil test recommendation. Adding organic matter improves phosphorus availability.",
                "ta": "மண் பரிசோதனை பரிந்துரைப்படி விதைப்பு நேரத்தில் மணிச்சத்து உரம் இடவும். கரிமப் பொருள் சேர்ப்பது மணிச்சத்து கிடைப்பதை மேம்படுத்தும்.",
            }
        )
    if k_level == "low":
        deficiencies.append({"key": "K", "en": "Potassium is low", "ta": "சாம்பல் சத்து குறைவாக உள்ளது"})
        suggestions.append(
            {
                "en": "Apply potash as advised by your soil test card. Avoid removing crop residues that recycle potassium.",
                "ta": "மண் பரிசோதனை அறிவுரைப்படி சாம்பல் சத்து உரம் இடவும். சாம்பல் சத்தை மீண்டும் மண்ணுக்குத் தரும் பயிர் எச்சங்களை எரிக்க வேண்டாம்.",
            }
        )

    if ph_level == "acidic":
        suggestions.append(
            {
                "en": "Soil is acidic. Apply agricultural lime only in the dose recommended by a soil test; lime needs to be mixed into the soil before the next crop.",
                "ta": "மண் அமிலத்தன்மை கொண்டது. மண் பரிசோதனை பரிந்துரைத்த அளவில் மட்டுமே வேளாண் சுண்ணாம்பு இடவும்; அடுத்த பயிருக்கு முன் மண்ணில் நன்கு கலக்கவும்.",
            }
        )
    elif ph_level == "alkaline":
        suggestions.append(
            {
                "en": "Soil is alkaline. Add organic matter and gypsum only after soil-test advice. Avoid over-irrigation with high-salt water.",
                "ta": "மண் காரத்தன்மை கொண்டது. மண் பரிசோதனை ஆலோசனைக்குப் பிறகு கரிமப் பொருள் மற்றும் ஜிப்சம் சேர்க்கவும். உப்பு அதிகமுள்ள நீரால் அளவுக்கு மீறி பாசனம் செய்ய வேண்டாம்.",
            }
        )

    if moisture_level == "dry":
        suggestions.append(
            {
                "en": "Soil moisture is low. Add mulch and plan light, timely irrigation; avoid deep ploughing in dry conditions.",
                "ta": "மண் ஈரப்பதம் குறைவாக உள்ளது. மண் மூடி (mulch) இட்டு, தக்க நேரத்தில் இலகுவான பாசனம் செய்யவும்; வறண்ட நிலையில் ஆழமாக உழ வேண்டாம்.",
            }
        )
    elif moisture_level == "very_wet":
        suggestions.append(
            {
                "en": "Soil is very wet. Improve drainage before sowing and avoid working the field while it is waterlogged.",
                "ta": "மண் மிகவும் ஈரமாக உள்ளது. விதைப்புக்கு முன் வடிகால் வசதியை மேம்படுத்தவும்; நீர் தேங்கிய நிலையில் நிலத்தில் வேலை செய்ய வேண்டாம்.",
            }
        )

    if oc_level == "low":
        deficiencies.append({"key": "OC", "en": "Organic carbon is low", "ta": "கரிமக் கார்பன் குறைவாக உள்ளது"})
        suggestions.append(
            {
                "en": "Increase organic carbon with compost, green manure or crop residue mulch. Apply a little every season rather than a large amount once.",
                "ta": "தொழு உரம், பசுந்தாள் உரம் அல்லது பயிர் எச்ச மூடியால் கரிமக் கார்பனை அதிகரிக்கவும். ஒரே முறையில் அதிக அளவு இல்லாமல் ஒவ்வொரு பட்டத்திலும் கொஞ்சம் சேர்க்கவும்.",
            }
        )
    elif oc_level is None:
        suggestions.append(
            {
                "en": "Organic carbon was not measured. Add it to your next soil test to get a more complete fertility picture.",
                "ta": "கரிமக் கார்பன் அளவிடப்படவில்லை. முழுமையான மண் வளத்தை அறிய அடுத்த மண் பரிசோதனையில் இதைச் சேர்க்கவும்.",
            }
        )

    if not suggestions:
        suggestions.append(
            {
                "en": "Soil parameters are within general ranges. Continue balanced fertilisation based on soil-test advice and add organic matter regularly.",
                "ta": "மண் அளவுகள் பொதுவான எல்லைக்குள் உள்ளன. மண் பரிசோதனை அறிவுரைப்படி சமநிலை உரமிடலைத் தொடரவும்; தொடர்ந்து கரிமப் பொருள் சேர்க்கவும்.",
            }
        )

    return {
        "fertility_score": fertility_score,
        "fertility_class": fertility_class,
        "condition": {
            "high": {"en": "Fertile soil", "ta": "வளமான மண்"},
            "moderate": {"en": "Moderately fertile soil", "ta": "மிதமான வளமுள்ள மண்"},
            "low": {"en": "Low fertility soil", "ta": "குறைந்த வளமுள்ள மண்"},
        }[fertility_class],
        "nutrients": nutrient_meta,
        "ph": {
            "level": ph_level,
            "score": round(ph_score, 1),
            "en": {"acidic": "Acidic", "ideal": "Near neutral (ideal)", "alkaline": "Alkaline"}[ph_level],
            "ta": {"acidic": "அமிலத்தன்மை", "ideal": "நடுநிலைக்கு அருகில் (சிறந்தது)", "alkaline": "காரத்தன்மை"}[ph_level],
        },
        "moisture": {
            "level": moisture_level,
            "score": moisture_score,
            "en": {"dry": "Dry", "moderate": "Moderate", "moist": "Moist", "very_wet": "Very wet"}[moisture_level],
            "ta": {"dry": "உலர்ந்தது", "moderate": "மிதமானது", "moist": "ஈரமானது", "very_wet": "மிக ஈரமானது"}[moisture_level],
        },
        "organic_carbon": {
            "measured": oc_level is not None,
            "level": oc_level,
            "unit": "%",
            "en": None if oc_level is None else {"low": "Low", "medium": "Medium", "high": "High"}[oc_level],
            "ta": None if oc_level is None else {"low": "குறைவு", "medium": "மிதமானது", "high": "அதிகம்"}[oc_level],
        },
        "deficiencies": deficiencies,
        "suggestions": suggestions,
        "soil_type": soil_type,
        "method": {
            "en": (
                "Rule-based assessment using common soil-test interpretation bands. "
                "N: low <280, medium 280-560, high >560 kg/ha; P: low <10, medium 10-25, high >25 kg/ha; "
                "K: low <110, medium 110-280, high >280 kg/ha; pH ideal 6.0-7.5; "
                "organic carbon low <0.5%, medium 0.5-0.75%, high >0.75%."
            ),
            "ta": (
                "பொதுவான மண் பரிசோதனை வரம்புகளின் அடிப்படையிலான விதி முறை மதிப்பீடு. "
                "N: 280க்குக் கீழ் குறைவு, 280-560 மிதம், 560க்கு மேல் அதிகம் (kg/ha); P: 10க்குக் கீழ் குறைவு, 10-25 மிதம், 25க்கு மேல் அதிகம்; "
                "K: 110க்குக் கீழ் குறைவு, 110-280 மிதம், 280க்கு மேல் அதிகம்; pH சிறந்த அளவு 6.0-7.5; "
                "கரிமக் கார்பன் 0.5%க்குக் கீழ் குறைவு, 0.5-0.75% மிதம், 0.75%க்கு மேல் அதிகம்."
            ),
        },
        "disclaimer": {
            "en": "This is an interpretative guide, not a substitute for a laboratory soil test or fertiliser recommendation.",
            "ta": "இது ஒரு விளக்க வழிகாட்டி மட்டுமே; ஆய்வக மண் பரிசோதனை அல்லது உரப் பரிந்துரைக்கு மாற்றல்ல.",
        },
    }
