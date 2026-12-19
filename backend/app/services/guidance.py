"""Bilingual farmer guidance content with references."""

from __future__ import annotations

GUIDANCE_ITEMS = [
    {
        "key": "soil",
        "title_en": "Soil improvement",
        "title_ta": "மண் வளம் மேம்பாடு",
        "body_en": (
            "Test soil at least once every two seasons at a Soil Health Card centre. Use the test result to decide "
            "fertiliser doses instead of applying the same quantity every year. Add well-decomposed farmyard manure "
            "or compost, grow green manure crops such as daincha before paddy, and return crop residues where possible. "
            "Correct acidity or alkalinity only on soil-test advice."
        ),
        "body_ta": (
            "ஒவ்வொரு இரண்டு பட்டங்களுக்கு ஒருமுறை மண் பரிசோதனை செய்யுங்கள் (மண் வள அட்டை மையம்). ஒவ்வொரு ஆண்டும் "
            "ஒரே அளவு உரம் இடுவதற்குப் பதிலாக பரிசோதனை முடிவின்படி உர அளவை முடிவு செய்யுங்கள். நன்கு மக்கிய தொழு உரம் "
            "அல்லது உரமாக்கப்பட்ட கம்போஸ்ட் சேர்க்கவும்; நெல்லுக்கு முன் தக்கைப்பூண்டி போன்ற பசுந்தாள் உரப் பயிர்களை "
            "வளர்க்கவும்; சாத்தியமான இடங்களில் பயிர் எச்சங்களை மண்ணில் சேர்க்கவும். அமில/காரத் தன்மையை மண் "
            "பரிசோதனை ஆலோசனைப்படி மட்டுமே சரிசெய்யுங்கள்."
        ),
        "reference_en": "Soil Health Card Scheme (soilhealth.dac.gov.in); TNAU Agritech Portal — soil testing.",
        "reference_ta": "மண் வள அட்டை திட்டம் (soilhealth.dac.gov.in); TNAU வேளாண் தொழில்நுட்ப இணையதளம் — மண் பரிசோதனை.",
    },
    {
        "key": "water",
        "title_en": "Water conservation",
        "title_ta": "நீர் சேமிப்பு",
        "body_en": (
            "Harvest rainwater from roofs and field runoff into farm ponds, recharge pits or lined tanks. Level fields "
            "to avoid uneven irrigation, mulch to reduce evaporation, and repair canal outlets and pipes before the season. "
            "Schedule irrigation using soil moisture rather than a fixed daily habit. Drip and sprinkler systems usually "
            "use water more efficiently than flood irrigation."
        ),
        "body_ta": (
            "கூரை மற்றும் வயல் மழைநீரை பண்ணைக் குட்டை, நீர் ஊட்டக் குழி அல்லது பூச்சு கலன் மூலம் சேமியுங்கள். சீரற்ற "
            "பாசனத்தைத் தவிர்க்க நிலத்தை சமப்படுத்துங்கள்; நீராவியைக் குறைக்க மூடி இடுங்கள்; பட்டம் தொடங்கும் முன் "
            "கால்வாய் மற்றும் குழாய்களைப் பழுதுபாருங்கள். தினமும் ஒரே அளவு நீர் ஊற்றுவதற்குப் பதிலாக மண் ஈரப்பதத்தைப் "
            "பார்த்து பாசனம் செய்யுங்கள். துளி மற்றும் தெளிப்பு பாசனம் பொதுவாக வெள்ளப் பாசனத்தை விட நீரைச் சிக்கனமாகப் "
            "பயன்படுத்தும்."
        ),
        "reference_en": "FAO — Crop water requirements and irrigation scheduling; TNAU Agritech Portal — water management.",
        "reference_ta": "FAO — பயிர் நீர் தேவை மற்றும் பாசன திட்டமிடல்; TNAU வேளாண் தொழில்நுட்ப இணையதளம் — நீர் மேலாண்மை.",
    },
    {
        "key": "season",
        "title_en": "Seasonal crop planning in Tamil Nadu",
        "title_ta": "தமிழ்நாட்டில் பட்டப் பயிர் திட்டமிடல்",
        "body_en": (
            "Tamil Nadu has distinct sowing seasons: Chithirai (Apr-May), Aadi (Jul-Aug), Purattasi (Sep-Oct), "
            "Thai (Jan-Feb) and Margazhi (Dec-Jan), plus the north-east monsoon (Oct-Dec). Choose crop duration to fit "
            "the water available in that season. Do not sow a long-duration crop if the tank or borewell supply may end "
            "before harvest. Use the current season's local advisory from the Joint Director of Agriculture."
        ),
        "body_ta": (
            "தமிழ்நாட்டில் சித்திரை (ஏப்ரல்-மே), ஆடி (ஜூலை-ஆகஸ்ட்), புரட்டாசி (செப்டம்பர்-அக்டோபர்), தை "
            "(ஜனவரி-பிப்ரவரி), மார்கழி (டிசம்பர்-ஜனவரி) மற்றும் வடகிழக்கு பருவமழை (அக்டோபர்-டிசம்பர்) போன்ற "
            "விதைப்புப் பட்டங்கள் உள்ளன. அந்தப் பட்டத்தில் கிடைக்கும் நீருக்கு ஏற்ற பயிர் காலத்தைத் தேர்ந்தெடுக்கவும். "
            "அறுவடைக்கு முன் ஏரி அல்லது ஆழ்துளைக் கிணற்று நீர் தீர்ந்துவிடும் எனில் நீண்ட காலப் பயிரை விதைக்க வேண்டாம். "
            "மாவட்ட வேளாண்மை இணை இயக்குநர் அலுவலகத்தின் தற்போதைய பட்ட ஆலோசனையைப் பயன்படுத்தவும்."
        ),
        "reference_en": "TNAU Agritech Portal — crop calendar; Tamil Nadu Department of Agriculture seasonal advisories.",
        "reference_ta": "TNAU வேளாண் தொழில்நுட்ப இணையதளம் — பயிர் நாட்காட்டி; தமிழ்நாடு வேளாண்மைத் துறையின் பட்ட ஆலோசனைகள்.",
    },
    {
        "key": "organic",
        "title_en": "Organic and natural farming",
        "title_ta": "இயற்கை வேளாண்மை",
        "body_en": (
            "Organic farming is not simply 'no chemical'. It requires planned nutrient supply through compost, vermicompost, "
            "green manure, biofertilisers and crop rotation, plus non-chemical pest management. Transition gradually, keep "
            "records of inputs, and expect yield to stabilise over a few seasons. Verify premium-price buyers before "
            "converting a large area."
        ),
        "body_ta": (
            "இயற்கை வேளாண்மை என்பது 'இரசாயனம் இல்லை' என்பது மட்டுமல்ல. மண்புழு உரம், கம்போஸ்ட், பசுந்தாள் உரம், "
            "உயிர் உரங்கள் மற்றும் பயிர் சுழற்சி மூலம் திட்டமிட்ட ஊட்டச்சத்து வழங்க வேண்டும்; இரசாயனமற்ற பூச்சி "
            "மேலாண்மையும் தேவை. படிப்படியாக மாறுங்கள்; உள்ளீடுகளைப் பதிவு செய்யுங்கள்; சில பட்டங்களில் விளைச்சல் "
            "நிலைபெறும். பெரிய பரப்பை மாற்றுவதற்கு முன் உயர் விலை வாங்கும் விற்பனையாளர்களை உறுதிப்படுத்துங்கள்."
        ),
        "reference_en": "TNAU organic farming package of practices; ICAR-Indian Institute of Organic Farming.",
        "reference_ta": "TNAU இயற்கை வேளாண்மை பயிற்சி நூல்; ICAR-இந்திய இயற்கை வேளாண்மை நிறுவனம்.",
    },
    {
        "key": "irrigation",
        "title_en": "Irrigation management",
        "title_ta": "பாசன மேலாண்மை",
        "body_en": (
            "Irrigate at critical stages: germination, tillering/branching, flowering and grain/fruit filling. Early morning "
            "irrigation reduces evaporation. Check moisture by digging 10-15 cm rather than judging only the surface. "
            "For drip, clean filters and lines regularly and run small, frequent cycles. Never mix irrigation scheduling "
            "across crops blindly — water use differs by crop, soil and weather."
        ),
        "body_ta": (
            "முளைப்பு, தூர்/கிளை வளர்ச்சி, பூக்கும் காலம், தானியம்/காய் நிரம்பும் காலம் ஆகிய முக்கிய நிலைகளில் "
            "பாசனம் செய்யுங்கள். அதிகாலை பாசனம் நீராவியைக் குறைக்கும். மேற்பரப்பை மட்டும் பாராமல் 10-15 செ.மீ "
            "ஆழத்தில் தோண்டி ஈரப்பதத்தைச் சரிபார்க்கவும். துளி பாசனத்தில் வடிகட்டி மற்றும் குழாய்களை அடிக்கடி "
            "சுத்தம் செய்து சிறிய அளவில் அடிக்கடி இயக்கவும். பயிர், மண், வானிலைக்கு ஏற்ப நீர் தேவை மாறும் என்பதால் "
            "ஒரு பயிரின் அட்டவணையை மற்ற பயிருக்கு அப்படியே பயன்படுத்த வேண்டாம்."
        ),
        "reference_en": "FAO irrigation and drainage resources; TNAU micro-irrigation guidance.",
        "reference_ta": "FAO பாசன மற்றும் வடிகால் வளங்கள்; TNAU நுண் பாசன வழிகாட்டல்.",
    },
    {
        "key": "rotation",
        "title_en": "Crop rotation and soil health",
        "title_ta": "பயிர் சுழற்சி மற்றும் மண் வளம்",
        "body_en": (
            "Avoid growing the same cereal in the same field every season. Rotate cereals with pulses such as black gram, "
            "green gram or cowpea, which add nitrogen and break pest cycles. Include a deep-rooted crop occasionally. "
            "Keep a simple field diary of crop, variety, sowing date, inputs and yield — it makes the next decision easier."
        ),
        "body_ta": (
            "ஒரே நிலத்தில் ஒவ்வொரு பட்டமும் ஒரே தானியப் பயிரை வளர்க்க வேண்டாம். உளுந்து, பச்சைப்பயறு, "
            "காராமணி போன்ற பயறு வகைகளுடன் சுழற்சி செய்யுங்கள்; இவை தழைச்சத்தைச் சேர்த்து பூச்சி சுழற்சியை உடைக்கும். "
            "ஆழ வேருடைய பயிரையும் அவ்வப்போது சேர்க்கவும். பயிர், இனம், விதைப்பு தேதி, உள்ளீடு மற்றும் விளைச்சல் "
            "ஆகியவற்றை எளிய வயல் குறிப்பேட்டில் எழுதுங்கள் — அடுத்த முடிவு எளிதாகும்."
        ),
        "reference_en": "ICAR package of practices; TNAU crop rotation recommendations.",
        "reference_ta": "ICAR பயிற்சி நூல்; TNAU பயிர் சுழற்சி பரிந்துரைகள்.",
    },
    {
        "key": "pest",
        "title_en": "Pest and disease scouting",
        "title_ta": "பூச்சி மற்றும் நோய் கண்காணிப்பு",
        "body_en": (
            "Walk the field at least twice a week and check the underside of leaves. Use yellow/blue sticky traps and "
            "pheromone traps for early warning. Identify the pest before spraying and use the recommended dose; do not "
            "mix several pesticides without advice. Protect pollinators by avoiding sprays during flowering. Contact the "
            "local Plant Protection Centre for difficult cases."
        ),
        "body_ta": (
            "வாரத்திற்கு குறைந்தது இருமுறை வயலில் நடந்து இலைகளின் அடிப்பகுதியைப் பாருங்கள். மஞ்சள்/நீல ஒட்டுப் பொறிகள் "
            "மற்றும் இனக்கவர்ச்சி பொறிகளை முன்னெச்சரிக்கைக்குப் பயன்படுத்துங்கள். தெளிப்பதற்கு முன் பூச்சியை அடையாளம் "
            "கண்டு பரிந்துரைக்கப்பட்ட அளவை மட்டும் பயன்படுத்துங்கள்; ஆலோசனை இல்லாமல் பல பூச்சிக்கொல்லிகளைக் கலக்க "
            "வேண்டாம். பூக்கும் காலத்தில் தெளிப்பதைத் தவிர்த்து தேனீக்களைப் பாதுகாக்கவும். கடினமான பிரச்சினைகளுக்கு "
            "உள்ளூர் பயிர்ப் பாதுகாப்பு மையத்தை அணுகவும்."
        ),
        "reference_en": "TNAU Agritech Portal — crop protection; Directorate of Plant Protection, Quarantine & Storage.",
        "reference_ta": "TNAU வேளாண் தொழில்நுட்ப இணையதளம் — பயிர்ப் பாதுகாப்பு; தாவரப் பாதுகாப்பு இயக்ககம்.",
    },
    {
        "key": "market",
        "title_en": "Market and risk planning",
        "title_ta": "சந்தை மற்றும் ஆபத்து திட்டமிடல்",
        "body_en": (
            "Check current prices on the Tamil Nadu Agricultural Marketing Department / Agmarknet portal before choosing "
            "a crop. Growing a crop because last year's price was high can lead to oversupply. Plan for at least two "
            "buyers, keep quality grading in mind, and consider crop insurance where available. Do not borrow for a "
            "high-input crop without confirming water supply and a realistic market price."
        ),
        "body_ta": (
            "பயிரைத் தேர்ந்தெடுக்கும் முன் தமிழ்நாடு வேளாண் வணிகத்துறை / Agmarknet இணையதளத்தில் தற்போதைய விலையைப் "
            "பாருங்கள். கடந்த ஆண்டு விலை அதிகமாக இருந்ததால் அதே பயிரை அனைவரும் பயிரிட்டால் விற்பனை மிகுதியாகி விலை "
            "குறையலாம். குறைந்தது இரண்டு வாங்குபவர்களைத் திட்டமிடுங்கள், தர வகைப்படுத்தலைக் கவனியுங்கள், "
            "கிடைக்கும் பயிர்க் காப்பீட்டைப் பரிசீலியுங்கள். நீர் வசதி மற்றும் நியாயமான சந்தை விலையை உறுதிப்படுத்தாமல் "
            "அதிக உள்ளீட்டு பயிருக்குக் கடன் வாங்க வேண்டாம்."
        ),
        "reference_en": "Agmarknet (agmarknet.gov.in); Tamil Nadu Agricultural Marketing Department.",
        "reference_ta": "Agmarknet (agmarknet.gov.in); தமிழ்நாடு வேளாண் வணிகத்துறை.",
    },
]


def get_guidance() -> dict:
    return {
        "items": GUIDANCE_ITEMS,
        "notice_en": (
            "This guidance is general educational information for Tamil Nadu farmers. Farming decisions depend on the "
            "actual field, water supply, market and weather. Consult your local agricultural officer / Krishi Vigyan "
            "Kendra before making a major cultivation or investment decision."
        ),
        "notice_ta": (
            "இந்த வழிகாட்டல் தமிழ்நாடு விவசாயிகளுக்கான பொதுவான கல்வித் தகவல் மட்டுமே. உண்மையான நிலம், நீர் வசதி, "
            "சந்தை மற்றும் வானிலையைப் பொறுத்து முடிவுகள் மாறும். பெரிய விவசாய அல்லது முதலீட்டு முடிவை எடுக்கும் முன் "
            "உள்ளூர் விவசாய அதிகாரி / கிருஷி விஞ்ஞான் கேந்திராவை அணுகவும்."
        ),
    }
