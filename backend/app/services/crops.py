"""Bilingual crop catalogue used by ML results and rule-based assessments.

Only crops present in the trained dataset are listed with ML predictions.
Water figures are broad seasonal crop-water *categories* in mm from general
agronomic references (FAO crop water guidance / ICAR-TNAU advisories); they are
not a field-specific irrigation schedule. Always confirm with a local officer.
"""

from __future__ import annotations

CROP_CATALOG: dict[str, dict] = {
    "rice": {
        "en": "Rice", "ta": "நெல்",
        "description_en": "Staple food crop grown in wet or irrigated fields. Needs standing water during active growth.",
        "description_ta": "ஈரமான நிலங்களில் பயிரிடப்படும் முக்கிய உணவு பயிர். வளர்ச்சி காலத்தில் நீர்த்தேக்கம் தேவை.",
        "season_en": "Kharif (Jun-Sep) and Rabi (Nov-Feb) where irrigation is available",
        "season_ta": "காரிஃப் (ஜூன்-செப்டம்பர்), நீர்ப்பாசனம் இருந்தால் ராபி (நவம்பர்-பிப்ரவரி)",
        "water_en": "High water need; keep soil saturated, avoid prolonged drought at flowering.",
        "water_ta": "அதிக நீர் தேவை; மண் ஈரமாக இருக்க வேண்டும். பூக்கும் காலத்தில் நீர் பஞ்சம் வேண்டாம்.",
        "water_mm": 1200,
    },
    "maize": {
        "en": "Maize", "ta": "மக்காச்சோளம்",
        "description_en": "Short-duration cereal used for food, feed and industry. Responds well to balanced nutrients.",
        "description_ta": "குறுகிய காலத்தில் முதிரும் தானியப் பயிர். சமமான உரம் கொடுத்தால் நல்ல விளைச்சல்.",
        "season_en": "Kharif and summer irrigated crop",
        "season_ta": "காரிஃப் மற்றும் கோடைப் பாசனப் பயிர்",
        "water_en": "Moderate water need; critical at tasseling and grain filling.",
        "water_ta": "மிதமான நீர் தேவை; சல்லி வெளியேறும் காலத்திலும் தானியம் நிரம்பும் காலத்திலும் நீர் முக்கியம்.",
        "water_mm": 600,
    },
    "groundnut": {
        "en": "Groundnut", "ta": "நிலக்கடலை",
        "description_en": "Oilseed pulse crop suited to well-drained sandy loam soils. Not present in the ML training dataset.",
        "description_ta": "நன்கு நீர் வடியும் மணல் களிமண் நிலங்களுக்கு ஏற்ற எண்ணெய் பயிர். ML பயிற்சி தரவில் இல்லை.",
        "season_en": "Kharif and post-kharif in Tamil Nadu",
        "season_ta": "தமிழ்நாட்டில் காரிஃப் மற்றும் காரிஃப் பின்னர்",
        "water_en": "Low to moderate water need; avoid waterlogging.",
        "water_ta": "குறைந்த முதல் மிதமான நீர் தேவை; நிலத்தில் நீர் தேங்குவதைத் தவிர்க்கவும்.",
        "water_mm": 500,
    },
    "sugarcane": {
        "en": "Sugarcane", "ta": "கரும்பு",
        "description_en": "Long-duration cash crop needing abundant water and fertile soil. Not present in the ML training dataset.",
        "description_ta": "அதிக நீரும் வளமான மண்ணும் தேவையான நீண்ட கால பணப்பயிர். ML பயிற்சி தரவில் இல்லை.",
        "season_en": "Planting depends on irrigation; often Feb-Apr or June-Aug",
        "season_ta": "நீர்ப்பாசனத்தைப் பொறுத்து பொதுவாக பிப்ரவரி-ஏப்ரல் அல்லது ஜூன்-ஆகஸ்ட்",
        "water_en": "Very high water need throughout the long crop period.",
        "water_ta": "நீண்ட பயிர் காலம் முழுவதும் மிக அதிக நீர் தேவை.",
        "water_mm": 1800,
    },
    "blackgram": {
        "en": "Black gram", "ta": "உளுந்து",
        "description_en": "Short-duration pulse, useful in crop rotation and improves soil fertility.",
        "description_ta": "குறுகிய காலப் பயறு வகை. பயிர் சுழற்சியில் மண் வளத்தை மேம்படுத்தும்.",
        "season_en": "Kharif, rabi and summer depending on irrigation",
        "season_ta": "காரிஃப், ராபி, கோடை (நீர்ப்பாசனம் இருந்தால்)",
        "water_en": "Low water need; sensitive to excess water.",
        "water_ta": "குறைந்த நீர் தேவை; அதிக நீர் கேடு செய்யும்.",
        "water_mm": 300,
    },
    "greengram": {
        "en": "Green gram", "ta": "பச்சைப்பயறு",
        "description_en": "Quick-growing pulse suitable for dryland and rotation. Good source of protein.",
        "description_ta": "விரைவாக வளரும் பயறு வகை; வறண்ட நிலங்களுக்கும் சுழற்சிக்கும் ஏற்றது.",
        "season_en": "Kharif and summer",
        "season_ta": "காரிஃப் மற்றும் கோடை",
        "water_en": "Low water need; one or two life-saving irrigations may be enough.",
        "water_ta": "குறைந்த நீர் தேவை; ஒன்று அல்லது இரண்டு உயிர் காப்பு நீர்ப்பாசனம் போதுமானது.",
        "water_mm": 250,
    },
    "mungbean": {
        "en": "Green gram", "ta": "பச்சைப்பயறு",
        "description_en": "Same crop as green gram; dataset label is mungbean.",
        "description_ta": "பச்சைப்பயறையே குறிக்கும்; தரவில் mungbean என உள்ளது.",
        "season_en": "Kharif and summer", "season_ta": "காரிஃப் மற்றும் கோடை",
        "water_en": "Low water need.", "water_ta": "குறைந்த நீர் தேவை.", "water_mm": 250,
    },
    "chickpea": {
        "en": "Chickpea", "ta": "கொண்டைக்கடலை",
        "description_en": "Rabi pulse crop suited to cool, dry weather and well-drained soils.",
        "description_ta": "குளிர்ந்த, உலர்ந்த காலநிலைக்கும் நீர் வடியும் நிலத்திற்கும் ஏற்ற ராபி பயறு.",
        "season_en": "Rabi (Oct-Mar)", "season_ta": "ராபி (அக்டோபர்-மார்ச்)",
        "water_en": "Low water need; avoid waterlogging.",
        "water_ta": "குறைந்த நீர் தேவை; நீர் தேங்குவதைத் தவிர்க்கவும்.", "water_mm": 250,
    },
    "kidneybeans": {
        "en": "Kidney bean", "ta": "ராஜ்மா அவரை",
        "description_en": "Pulse crop for cooler hills and irrigated plains.",
        "description_ta": "குளிர்ந்த மலைப் பகுதிகளுக்கும் பாசன சமவெளிகளுக்கும் ஏற்ற அவரை வகை.",
        "season_en": "Rabi / winter", "season_ta": "ராபி / குளிர்காலம்",
        "water_en": "Moderate water need.", "water_ta": "மிதமான நீர் தேவை.", "water_mm": 400,
    },
    "pigeonpeas": {
        "en": "Pigeon pea", "ta": "துவரை",
        "description_en": "Deep-rooted pulse tolerant of dry spells; good for rotations.",
        "description_ta": "ஆழ வேருடைய, வறட்சியைத் தாங்கும் பயறு; சுழற்சிக்கு நல்லது.",
        "season_en": "Kharif / long duration", "season_ta": "காரிஃப் / நீண்ட காலம்",
        "water_en": "Low to moderate water need.", "water_ta": "குறைந்த முதல் மிதமான நீர் தேவை.", "water_mm": 350,
    },
    "mothbeans": {
        "en": "Moth bean", "ta": "மொத்து அவரை",
        "description_en": "Hardy pulse for arid and semi-arid areas.",
        "description_ta": "வறண்ட மற்றும் குறை வறண்ட பகுதிகளுக்கு ஏற்ற உறுதியான பயறு.",
        "season_en": "Kharif", "season_ta": "காரிஃப்",
        "water_en": "Low water need.", "water_ta": "குறைந்த நீர் தேவை.", "water_mm": 200,
    },
    "lentil": {
        "en": "Lentil", "ta": "மசூர் பருப்பு",
        "description_en": "Cool-season pulse suited to well-drained loamy soils.",
        "description_ta": "குளிர் கால பயறு; நீர் வடியும் களிமண் நிலங்களுக்கு ஏற்றது.",
        "season_en": "Rabi", "season_ta": "ராபி",
        "water_en": "Low water need.", "water_ta": "குறைந்த நீர் தேவை.", "water_mm": 250,
    },
    "cotton": {
        "en": "Cotton", "ta": "பருத்தி",
        "description_en": "Cash fibre crop needing warm weather, good drainage and careful pest management.",
        "description_ta": "வெப்பம், நல்ல நீர் வடிப்பு, பூச்சி மேலாண்மை தேவையான பணப்பயிர்.",
        "season_en": "Kharif", "season_ta": "காரிஃப்",
        "water_en": "Moderate water need; sensitive to waterlogging.",
        "water_ta": "மிதமான நீர் தேவை; நீர் தேங்குதல் கேடு.", "water_mm": 700,
    },
    "banana": {
        "en": "Banana", "ta": "வாழை",
        "description_en": "Perennial fruit crop needing fertile soil, regular water and good drainage.",
        "description_ta": "வளமான மண், தொடர்ச்சியான நீர், நல்ல வடிப்பு தேவையான பழப் பயிர்.",
        "season_en": "Year-round planting where irrigation is available",
        "season_ta": "நீர்ப்பாசனம் இருந்தால் ஆண்டு முழுவதும் நட்டு வளர்க்கலாம்",
        "water_en": "High water need but roots must not stand in water.",
        "water_ta": "அதிக நீர் தேவை; ஆனால் வேர்கள் நீரில் நிற்கக்கூடாது.", "water_mm": 1200,
    },
    "coconut": {
        "en": "Coconut", "ta": "தென்னை",
        "description_en": "Long-term perennial palm suited to coastal and humid tropical areas.",
        "description_ta": "கடலோர, ஈரப்பதமான வெப்பமண்டல பகுதிகளுக்கு ஏற்ற நீண்டகால மரப் பயிர்.",
        "season_en": "Year-round; planting before monsoon preferred",
        "season_ta": "ஆண்டு முழுவதும்; பருவமழைக்கு முன் நடுவது நல்லது",
        "water_en": "Moderate to high water need, especially during nut formation.",
        "water_ta": "மிதமான முதல் அதிக நீர் தேவை, குறிப்பாக காய் உருவாகும் காலத்தில்.", "water_mm": 900,
    },
    "mango": {
        "en": "Mango", "ta": "மாம்பழம்",
        "description_en": "Long-lived fruit tree; choose improved varieties suited to the district.",
        "description_ta": "நீண்ட கால பழ மரம்; மாவட்டத்திற்கு ஏற்ற மேம்பட்ட இனங்களைத் தேர்ந்தெடுக்கவும்.",
        "season_en": "Planting during monsoon; fruiting summer",
        "season_ta": "மழைக்காலத்தில் நட்டு, கோடையில் பழம்",
        "water_en": "Moderate water need; avoid waterlogging and provide drainage.",
        "water_ta": "மிதமான நீர் தேவை; நீர் தேங்குவதைத் தவிர்த்து வடிகால் ஏற்படுத்தவும்.", "water_mm": 700,
    },
    "pomegranate": {
        "en": "Pomegranate", "ta": "மாதுளை",
        "description_en": "Fruit crop tolerant of dry conditions once established.",
        "description_ta": "வளர்ந்த பிறகு வறட்சியைத் தாங்கும் பழப் பயிர்.",
        "season_en": "Year-round irrigated orchards", "season_ta": "ஆண்டு முழுவதும் பாசனத் தோட்டங்கள்",
        "water_en": "Low to moderate water need; drip irrigation is suitable.",
        "water_ta": "குறைந்த முதல் மிதமான நீர் தேவை; துளி நீர்ப்பாசனம் ஏற்றது.", "water_mm": 500,
    },
    "grapes": {
        "en": "Grapes", "ta": "திராட்சை",
        "description_en": "High-value fruit crop requiring controlled irrigation and trellis support.",
        "description_ta": "கட்டுப்படுத்திய நீர்ப்பாசனமும் பந்தல் ஆதாரமும் தேவையான மதிப்புமிக்க பழப் பயிர்.",
        "season_en": "Pruning and cropping cycles vary by region",
        "season_ta": "கத்தரித்தல் மற்றும் பழம் கொய்யும் சுழற்சி பகுதிக்கு ஏற்ப மாறும்",
        "water_en": "Moderate water need; drip is preferred.",
        "water_ta": "மிதமான நீர் தேவை; துளி நீர்ப்பாசனம் நல்லது.", "water_mm": 600,
    },
    "watermelon": {
        "en": "Watermelon", "ta": "தர்பூசணி",
        "description_en": "Warm-season fruit crop needing sandy, well-drained soil.",
        "description_ta": "வெப்ப கால பழப் பயிர்; மணல், நீர் வடியும் மண் தேவை.",
        "season_en": "Summer and kharif", "season_ta": "கோடை மற்றும் காரிஃப்",
        "water_en": "Moderate water need; reduce water near harvest.",
        "water_ta": "மிதமான நீர் தேவை; அறுவடைக்கு முன் நீர் குறைக்கவும்.", "water_mm": 400,
    },
    "muskmelon": {
        "en": "Muskmelon", "ta": "முலாம்பழம்",
        "description_en": "Short-duration warm-season fruit crop.",
        "description_ta": "குறுகிய கால வெப்ப கால பழப் பயிர்.",
        "season_en": "Summer", "season_ta": "கோடை",
        "water_en": "Moderate water need.", "water_ta": "மிதமான நீர் தேவை.", "water_mm": 400,
    },
    "apple": {
        "en": "Apple", "ta": "ஆப்பிள்",
        "description_en": "Temperate fruit tree; suitable only for cool hill regions, not most Tamil Nadu plains.",
        "description_ta": "குளிர் மலைப் பகுதிகளுக்கு ஏற்ற பழ மரம்; தமிழ்நாட்டு சமவெளிகளில் பொதுவாக ஏற்றதல்ல.",
        "season_en": "Winter planting in hill regions", "season_ta": "மலைப் பகுதிகளில் குளிர்கால நடவு",
        "water_en": "Moderate water need.", "water_ta": "மிதமான நீர் தேவை.", "water_mm": 700,
    },
    "orange": {
        "en": "Orange", "ta": "ஆரஞ்சு",
        "description_en": "Citrus fruit crop needing well-drained soil and protection from water stress.",
        "description_ta": "நீர் வடியும் மண்ணும் நீர் மன அழுத்தத்திலிருந்து பாதுகாப்பும் தேவையான பழப் பயிர்.",
        "season_en": "Year-round irrigated orchards", "season_ta": "ஆண்டு முழுவதும் பாசனத் தோட்டங்கள்",
        "water_en": "Moderate water need; drip is efficient.",
        "water_ta": "மிதமான நீர் தேவை; துளி நீர்ப்பாசனம் சிறப்பு.", "water_mm": 700,
    },
    "papaya": {
        "en": "Papaya", "ta": "பப்பாளி",
        "description_en": "Fast-growing tropical fruit crop needing good drainage and regular nutrition.",
        "description_ta": "விரைவாக வளரும் வெப்பமண்டல பழப் பயிர்; நல்ல வடிப்பும் ஊட்டச்சத்தும் தேவை.",
        "season_en": "Year-round where frost-free", "season_ta": "உறைபனி இல்லாத இடங்களில் ஆண்டு முழுவதும்",
        "water_en": "Moderate water need; avoid waterlogging.",
        "water_ta": "மிதமான நீர் தேவை; நீர் தேங்குவதைத் தவிர்க்கவும்.", "water_mm": 700,
    },
    "jute": {
        "en": "Jute", "ta": "சணல்",
        "description_en": "Fibre crop needing warm, humid weather and well-drained fertile soil.",
        "description_ta": "வெப்பம், ஈரப்பதம், வளமான நீர் வடியும் மண் தேவையான நார்ப் பயிர்.",
        "season_en": "Kharif", "season_ta": "காரிஃப்",
        "water_en": "Moderate to high water need.", "water_ta": "மிதமான முதல் அதிக நீர் தேவை.", "water_mm": 800,
    },
    "coffee": {
        "en": "Coffee", "ta": "காப்பி",
        "description_en": "Plantation crop for shaded, cool hill slopes with good drainage.",
        "description_ta": "நிழலுள்ள, குளிர்ந்த மலைச் சரிவுகளுக்கும் நல்ல வடிப்புக்கும் ஏற்ற தோட்டப் பயிர்.",
        "season_en": "Year-round in hill plantations", "season_ta": "மலைத் தோட்டங்களில் ஆண்டு முழுவதும்",
        "water_en": "Moderate water need; shade management is important.",
        "water_ta": "மிதமான நீர் தேவை; நிழல் மேலாண்மை முக்கியம்.", "water_mm": 800,
    },
}

ML_CROPS = [
    "apple", "banana", "blackgram", "chickpea", "coconut", "coffee", "cotton",
    "grapes", "jute", "kidneybeans", "lentil", "maize", "mango", "mothbeans",
    "mungbean", "muskmelon", "orange", "papaya", "pigeonpeas", "pomegranate",
    "rice", "watermelon",
]

# Crops that farmers ask about but which are not present in the public training dataset.
NOT_IN_MODEL = {
    "groundnut": {
        "en": "Groundnut", "ta": "நிலக்கடலை",
        "reason_en": "This crop is not in the training dataset, so the AI model cannot predict it.",
        "reason_ta": "இந்தப் பயிர் பயிற்சி தரவில் இல்லை, எனவே AI மாதிரி இதைக் கணிக்க முடியாது.",
    },
    "sugarcane": {
        "en": "Sugarcane", "ta": "கரும்பு",
        "reason_en": "This crop is not in the training dataset, so the AI model cannot predict it.",
        "reason_ta": "இந்தப் பயிர் பயிற்சி தரவில் இல்லை, எனவே AI மாதிரி இதைக் கணிக்க முடியாது.",
    },
    "fingermillet": {
        "en": "Finger millet (ragi)", "ta": "கேழ்வரகு",
        "reason_en": "Finger millet is not in the training dataset, so the AI model cannot predict it. It is still covered in general guidance.",
        "reason_ta": "கேழ்வரகு பயிற்சி தரவில் இல்லை, எனவே AI மாதிரி இதைக் கணிக்க முடியாது. பொதுவான வழிகாட்டலில் இது இடம்பெற்றுள்ளது.",
    },
}


def crop_info(key: str) -> dict:
    return CROP_CATALOG.get(
        key,
        {
            "en": key.title(),
            "ta": key,
            "description_en": "No detailed description is available for this crop.",
            "description_ta": "இந்தப் பயிருக்கு விரிவான விளக்கம் கிடைக்கவில்லை.",
            "season_en": "Consult your local agricultural officer.",
            "season_ta": "உள்ளூர் விவசாய அதிகாரியை அணுகவும்.",
            "water_en": "Water requirement depends on local conditions.",
            "water_ta": "நீர் தேவை உள்ளூர் நிலைமையைப் பொறுத்தது.",
            "water_mm": None,
        },
    )


def normalize_crop_key(value: str) -> str:
    key = value.strip().lower().replace(" ", "")
    aliases = {
        "blackgram": "blackgram",
        "greengram": "mungbean",
        "moong": "mungbean",
        "groundnut": "groundnut",
        "peanut": "groundnut",
        "sugarcane": "sugarcane",
    }
    return aliases.get(key, key)
