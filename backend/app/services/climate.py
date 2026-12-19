"""Climate assessment rules and real Open-Meteo weather retrieval."""

from __future__ import annotations

import time
from datetime import datetime, timezone
from typing import Any

import httpx

from ..config import settings


class WeatherUnavailable(RuntimeError):
    """Weather failure with display text for both supported languages."""

    def __init__(self, message_en: str, message_ta: str | None = None):
        super().__init__(message_en)
        self.messages = {"en": message_en, "ta": message_ta or message_en}


_WEATHER_CACHE: dict[tuple[float, float], tuple[float, dict]] = {}


def _score_range(value: float, ideal_low: float, ideal_high: float, acceptable_low: float, acceptable_high: float) -> float:
    if ideal_low <= value <= ideal_high:
        return 100.0
    if acceptable_low <= value <= acceptable_high:
        return 72.0
    width = max(ideal_high - ideal_low, 1.0)
    if value < acceptable_low:
        distance = acceptable_low - value
    else:
        distance = value - acceptable_high
    return max(10.0, 72.0 - (distance / width) * 55.0)


def assess_climate(
    temperature: float,
    humidity: float,
    rainfall: float,
    season: str | None = None,
    source: str = "Manual entry by farmer",
    fetched_at: datetime | None = None,
) -> dict:
    temp_score = _score_range(temperature, 20, 32, 15, 38)
    humidity_score = _score_range(humidity, 40, 80, 28, 92)
    rainfall_score = _score_range(rainfall, 300, 1200, 100, 2000)

    score = round(temp_score * 0.40 + humidity_score * 0.25 + rainfall_score * 0.35, 1)
    if score >= 75:
        status = "suitable"
    elif score >= 55:
        status = "moderate"
    else:
        status = "poor"

    warnings: list[dict] = []
    suggestions: list[dict] = []

    if temperature > 38:
        warnings.append(
            {
                "key": "heat",
                "en": "Very high temperature can cause flower drop and heat stress. Irrigate in the early morning or evening and use mulch.",
                "ta": "மிக அதிக வெப்பம் பூக்கள் உதிர்வதற்கும் வெப்ப அழுத்தத்திற்கும் வழிவகுக்கும். அதிகாலை அல்லது மாலையில் பாசனம் செய்யவும்; மண் மூடி பயன்படுத்தவும்.",
            }
        )
    if temperature < 15:
        warnings.append(
            {
                "key": "cold",
                "en": "Low temperature can slow germination and growth. Delay sowing of warm-season crops if cold nights continue.",
                "ta": "குறைந்த வெப்பநிலை முளைப்பையும் வளர்ச்சியையும் தாமதப்படுத்தும். குளிர்ந்த இரவுகள் தொடர்ந்தால் வெப்ப காலப் பயிர்களின் விதைப்பைத் தள்ளிப்போடவும்.",
            }
        )
    if humidity > 85:
        warnings.append(
            {
                "key": "humidity",
                "en": "High humidity raises fungal disease risk. Avoid overhead irrigation and check leaves regularly.",
                "ta": "அதிக ஈரப்பதம் பூஞ்சை நோய் அபாயத்தை அதிகரிக்கும். மேலிருந்து தெளிக்கும் பாசனத்தைத் தவிர்த்து இலைகளை அடிக்கடி பரிசோதிக்கவும்.",
            }
        )
    if rainfall < 100:
        warnings.append(
            {
                "key": "low_rain",
                "en": "Rainfall is low for this period. Plan supplementary irrigation and select drought-tolerant crops where water is limited.",
                "ta": "இந்தக் காலத்திற்கு மழைப்பொழிவு குறைவு. கூடுதல் பாசனத்தைத் திட்டமிடவும்; நீர் குறைவாக இருந்தால் வறட்சியைத் தாங்கும் பயிர்களைத் தேர்ந்தெடுக்கவும்.",
            }
        )
    if rainfall > 2000:
        warnings.append(
            {
                "key": "heavy_rain",
                "en": "Very high rainfall raises waterlogging and nutrient-loss risk. Ensure field drainage before sowing.",
                "ta": "மிக அதிக மழை நீர் தேங்குதல் மற்றும் ஊட்டச்சத்து இழப்பு அபாயத்தை அதிகரிக்கும். விதைப்புக்கு முன் வயல் வடிகாலை உறுதிப்படுத்தவும்.",
            }
        )
    if humidity < 30:
        warnings.append(
            {
                "key": "dry_air",
                "en": "Dry air increases evaporation. Mulch the soil and irrigate efficiently, preferably with drip.",
                "ta": "உலர்ந்த காற்று நீராவியை அதிகரிக்கும். மண்ணுக்கு மூடி இட்டு, துளி பாசனம் போன்ற சிக்கன முறையில் நீர் கொடுக்கவும்.",
            }
        )

    if status == "suitable":
        suggestions.append(
            {
                "en": "Climate indicators are broadly favourable. Match the crop and sowing date to the current season.",
                "ta": "காலநிலை குறிகாட்டிகள் பொதுவாக சாதகமாக உள்ளன. தற்போதைய பட்டத்திற்கு ஏற்ற பயிரையும் விதைப்பு நேரத்தையும் தேர்ந்தெடுக்கவும்.",
            }
        )
    else:
        suggestions.append(
            {
                "en": "Choose a season and crop that tolerate the current temperature and rainfall pattern; discuss alternatives with your local agricultural officer.",
                "ta": "தற்போதைய வெப்பநிலை மற்றும் மழை நிலைமையைத் தாங்கக்கூடிய பட்டம் மற்றும் பயிரைத் தேர்ந்தெடுக்கவும்; மாற்று வழிகள் குறித்து உள்ளூர் விவசாய அதிகாரியுடன் கலந்துரையாடவும்.",
            }
        )

    if season:
        seasonal = {
            "kharif": {"en": "Kharif / south-west monsoon", "ta": "காரிஃப் / தென்மேற்கு பருவமழை"},
            "rabi": {"en": "Rabi / north-east monsoon", "ta": "ராபி / வடகிழக்கு பருவமழை"},
            "summer": {"en": "Summer", "ta": "கோடை"},
            "navarai": {"en": "Margazhi (Dec-Jan)", "ta": "மார்கழி (டிசம்பர்-ஜனவரி)"},
            "sornavari": {"en": "Chithirai (Apr-May)", "ta": "சித்திரை (ஏப்ரல்-மே)"},
            "purattasi": {"en": "Purattasi (Sep-Oct)", "ta": "புரட்டாசி (செப்டம்பர்-அக்டோபர்)"},
            "aadi": {"en": "Aadi (Jul-Aug)", "ta": "ஆடி (ஜூலை-ஆகஸ்ட்)"},
            "thai": {"en": "Thai (Jan-Feb)", "ta": "தை (ஜனவரி-பிப்ரவரி)"},
        }.get(season.lower(), {"en": season, "ta": season})
    else:
        seasonal = None

    if fetched_at is None:
        fetched_at = datetime.now(timezone.utc)

    return {
        "score": score,
        "status": status,
        "status_label": {
            "suitable": {"en": "Climate suitable", "ta": "காலநிலை ஏற்றது"},
            "moderate": {"en": "Moderately suitable climate", "ta": "மிதமான ஏற்ற காலநிலை"},
            "poor": {"en": "Climate not favourable", "ta": "காலநிலை சாதகமில்லை"},
        }[status],
        "components": {
            "temperature": {"value": temperature, "unit": "°C", "score": round(temp_score, 1)},
            "humidity": {"value": humidity, "unit": "%", "score": round(humidity_score, 1)},
            "rainfall": {"value": rainfall, "unit": "mm", "score": round(rainfall_score, 1)},
        },
        "season": seasonal,
        "warnings": warnings,
        "suggestions": suggestions,
        "data_source": source,
        "fetched_at": fetched_at.isoformat(),
        "is_estimated": "manual" in source.lower() or "estimate" in source.lower(),
        "method": {
            "en": (
                "Rule-based index. Temperature is scored against a 20-32°C favourable band, humidity against 40-80%, "
                "and rainfall against 300-1200 mm for the assessment period. Scores are weighted 40/25/35. "
                "These are general agro-climatic ranges, not a field-level forecast."
            ),
            "ta": (
                "விதி அடிப்படையிலான குறியீடு. வெப்பநிலை 20-32°C, ஈரப்பதம் 40-80%, மழைப்பொழிவு 300-1200 mm "
                "என்ற பொதுவான சாதக வரம்புகளுடன் ஒப்பிடப்படுகிறது. மதிப்பெண் 40/25/35 எடையில் கணக்கிடப்படுகிறது. "
                "இவை பொதுவான வேளாண் காலநிலை வரம்புகள்; வயல் அளவிலான முன்னறிவிப்பு அல்ல."
            ),
        },
        "disclaimer": {
            "en": "Weather can change quickly. Always check the latest local forecast before spraying or irrigating.",
            "ta": "வானிலை விரைவாக மாறலாம். தெளிப்பு அல்லது பாசனத்திற்கு முன் சமீபத்திய உள்ளூர் வானிலை முன்னறிவிப்பைப் பாருங்கள்.",
        },
    }


def _weather_note(language: str) -> str:
    if language == "ta":
        return (
            "Open-Meteo என்பதிலிருந்து நேரடி வானிலை தகவல் பெறப்பட்டது. இது உங்கள் வயலில் நேரடியாக அளந்த தரவு அல்ல."
        )
    return "Live weather retrieved from Open-Meteo. It is not measured directly on your farm."


def fetch_weather(latitude: float, longitude: float) -> dict[str, Any]:
    key = (round(latitude, 3), round(longitude, 3))
    cached = _WEATHER_CACHE.get(key)
    now = time.time()
    if cached and now - cached[0] < settings.weather_cache_minutes * 60:
        return cached[1]

    params = {
        "latitude": latitude,
        "longitude": longitude,
        "current": "temperature_2m,relative_humidity_2m,precipitation,weather_code,wind_speed_10m",
        "daily": "precipitation_sum,temperature_2m_max,temperature_2m_min",
        "past_days": 7,
        "forecast_days": 7,
        "timezone": "auto",
    }
    try:
        with httpx.Client(timeout=settings.weather_timeout_seconds, follow_redirects=True) as client:
            response = client.get(settings.weather_api_base, params=params)
            response.raise_for_status()
            data = response.json()
    except Exception as exc:  # network / JSON / HTTP errors
        raise WeatherUnavailable(
            "Live weather is temporarily unavailable. You can enter temperature, humidity and rainfall manually.",
            "நேரடி வானிலை தற்காலிகமாக கிடைக்கவில்லை. வெப்பநிலை, ஈரப்பதம், மழைப்பொழிவு ஆகியவற்றை கைமுறையாக உள்ளிடலாம்.",
        ) from exc

    try:
        current = data["current"]
        daily = data["daily"]
        daily_rain = [float(v or 0) for v in daily["precipitation_sum"]]
        # The first 7 daily entries are the past week (including today).
        past_rain = round(sum(daily_rain[:7]), 1)
        forecast_rain = round(sum(daily_rain[7:]), 1)
        result = {
            "source": "Open-Meteo (open-meteo.com)",
            "fetched_at": datetime.now(timezone.utc).isoformat(),
            "temperature": float(current["temperature_2m"]),
            "humidity": float(current["relative_humidity_2m"]),
            "precipitation": float(current.get("precipitation") or 0),
            "rainfall_past_7_days": past_rain,
            "rainfall_forecast_7_days": forecast_rain,
            "weather_code": int(current.get("weather_code") or 0),
            "wind_speed": float(current.get("wind_speed_10m") or 0),
            "daily_dates": list(daily["time"]),
            "daily_rainfall": daily_rain,
            "note_en": _weather_note("en"),
            "note_ta": _weather_note("ta"),
        }
    except (KeyError, TypeError, ValueError) as exc:
        raise WeatherUnavailable(
            "Weather service returned incomplete data. Please enter values manually.",
            "வானிலை சேவை முழுமையற்ற தரவை வழங்கியது. தயவுசெய்து மதிப்புகளை கைமுறையாக உள்ளிடவும்.",
        ) from exc

    _WEATHER_CACHE[key] = (now, result)
    return result
