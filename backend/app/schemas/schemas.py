"""Pydantic request/response schemas."""

from __future__ import annotations

from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator, model_validator

Language = Literal["ta", "en"]


class ORMModel(BaseModel):
    model_config = ConfigDict(from_attributes=True)


# ---------------------------------------------------------------------------
# Authentication and users
# ---------------------------------------------------------------------------
class UserCreate(BaseModel):
    full_name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    mobile_number: str = Field(min_length=10, max_length=15)
    state: str = Field(default="Tamil Nadu", min_length=2, max_length=100)
    district: str = Field(min_length=2, max_length=100)
    village: str = Field(min_length=2, max_length=100)
    password: str = Field(min_length=8, max_length=100)
    confirm_password: str = Field(min_length=8, max_length=100)
    preferred_language: Language = "ta"

    @field_validator("mobile_number")
    @classmethod
    def digits_only(cls, v: str) -> str:
        cleaned = "".join(c for c in v if c.isdigit())
        if len(cleaned) < 10 or len(cleaned) > 15:
            raise ValueError("Mobile number must contain 10 to 15 digits")
        return cleaned

    @field_validator("password")
    @classmethod
    def strong_password(cls, v: str) -> str:
        if not any(c.isupper() for c in v) or not any(c.islower() for c in v) or not any(c.isdigit() for c in v):
            raise ValueError("Password must contain upper case, lower case and a number")
        return v

    @model_validator(mode="after")
    def passwords_match(self) -> "UserCreate":
        if self.password != self.confirm_password:
            raise ValueError("Passwords do not match")
        return self


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class ProfileUpdate(BaseModel):
    full_name: str | None = Field(default=None, min_length=2, max_length=120)
    mobile_number: str | None = Field(default=None, min_length=10, max_length=15)
    state: str | None = Field(default=None, min_length=2, max_length=100)
    district: str | None = Field(default=None, min_length=2, max_length=100)
    village: str | None = Field(default=None, min_length=2, max_length=100)


class PreferencesUpdate(BaseModel):
    language: Language
    extra: dict[str, Any] | None = None


class PasswordChange(BaseModel):
    current_password: str = Field(min_length=1, max_length=100)
    new_password: str = Field(min_length=8, max_length=100)

    @field_validator("new_password")
    @classmethod
    def strong_new_password(cls, v: str) -> str:
        if not any(c.isupper() for c in v) or not any(c.islower() for c in v) or not any(c.isdigit() for c in v):
            raise ValueError("New password must contain upper case, lower case and a number")
        return v


class UserOut(ORMModel):
    id: int
    full_name: str
    email: EmailStr
    mobile_number: str
    state: str
    district: str
    village: str
    preferred_language: str
    created_at: datetime


class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


# ---------------------------------------------------------------------------
# Lands
# ---------------------------------------------------------------------------
class LandBase(BaseModel):
    land_name: str = Field(min_length=2, max_length=120)
    state: str = Field(default="Tamil Nadu", max_length=100)
    district: str = Field(min_length=2, max_length=100)
    taluk: str = Field(min_length=2, max_length=100)
    village: str = Field(min_length=2, max_length=100)
    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)
    land_area: float = Field(gt=0, le=100000)
    area_unit: Literal["acres", "hectares", "cents"] = "acres"
    soil_type: str = Field(min_length=2, max_length=50)
    irrigation_source: str = Field(min_length=2, max_length=50)
    previous_crop: str | None = Field(default=None, max_length=100)
    land_slope: float | None = Field(default=None, ge=0, le=90)
    elevation: float | None = Field(default=None, ge=-500, le=9000)
    boundary_geojson: dict[str, Any] | None = None


class LandCreate(LandBase):
    pass


class LandUpdate(BaseModel):
    land_name: str | None = Field(default=None, min_length=2, max_length=120)
    state: str | None = None
    district: str | None = None
    taluk: str | None = None
    village: str | None = None
    latitude: float | None = Field(default=None, ge=-90, le=90)
    longitude: float | None = Field(default=None, ge=-180, le=180)
    land_area: float | None = Field(default=None, gt=0, le=100000)
    area_unit: Literal["acres", "hectares", "cents"] | None = None
    soil_type: str | None = None
    irrigation_source: str | None = None
    previous_crop: str | None = None
    land_slope: float | None = Field(default=None, ge=0, le=90)
    elevation: float | None = Field(default=None, ge=-500, le=9000)
    boundary_geojson: dict[str, Any] | None = None


class LandOut(ORMModel):
    id: int
    land_name: str
    state: str
    district: str
    taluk: str
    village: str
    latitude: float
    longitude: float
    land_area: float
    area_unit: str
    soil_type: str
    irrigation_source: str
    previous_crop: str | None
    land_slope: float | None
    elevation: float | None
    boundary_geojson: dict[str, Any] | None
    created_at: datetime


# ---------------------------------------------------------------------------
# Assessments
# ---------------------------------------------------------------------------
class SoilAssessmentCreate(BaseModel):
    nitrogen: float = Field(ge=0, le=2000)
    phosphorus: float = Field(ge=0, le=500)
    potassium: float = Field(ge=0, le=2000)
    ph: float = Field(ge=3, le=11)
    moisture: float = Field(ge=0, le=100)
    soil_type: str = Field(min_length=2, max_length=50)
    organic_carbon: float | None = Field(default=None, ge=0, le=20)
    notes: str | None = Field(default=None, max_length=1000)


class SoilAssessmentOut(ORMModel):
    id: int
    land_id: int
    nitrogen: float
    phosphorus: float
    potassium: float
    ph: float
    moisture: float
    soil_type: str
    organic_carbon: float | None
    fertility_score: float
    fertility_class: str
    result_json: dict[str, Any] | None
    created_at: datetime


class ClimateAssessmentCreate(BaseModel):
    temperature: float = Field(ge=-20, le=70)
    humidity: float = Field(ge=0, le=100)
    rainfall: float = Field(ge=0, le=10000, description="Rainfall in mm (recent seasonal total).")
    season: str | None = Field(default=None, max_length=50)
    weather_source: str = "Manual entry by farmer"
    is_manual: bool = True
    fetched_at: datetime | None = None


class ClimateAssessmentOut(ORMModel):
    id: int
    land_id: int
    temperature: float
    humidity: float
    rainfall: float
    season: str | None
    weather_source: str
    is_manual: bool
    fetched_at: datetime | None
    result_json: dict[str, Any] | None
    created_at: datetime


class WaterAssessmentCreate(BaseModel):
    water_availability: Literal["abundant", "adequate", "limited", "scarce"]
    irrigation_source: str = Field(min_length=2, max_length=50)
    rainfall: float = Field(ge=0, le=10000)
    soil_moisture: float = Field(ge=0, le=100)
    irrigation_method: Literal["drip", "sprinkler", "flood", "rainfed", "unknown"] = "unknown"
    water_quantity_liters: float | None = Field(default=None, ge=0, le=100000000)


class WaterAssessmentOut(ORMModel):
    id: int
    land_id: int
    water_availability: str
    irrigation_source: str
    rainfall: float
    soil_moisture: float
    irrigation_method: str | None
    water_quantity_liters: float | None
    score: float
    risk_level: str
    result_json: dict[str, Any] | None
    created_at: datetime


class CropRecommendationCreate(BaseModel):
    nitrogen: float | None = Field(default=None, ge=0, le=2000)
    phosphorus: float | None = Field(default=None, ge=0, le=500)
    potassium: float | None = Field(default=None, ge=0, le=2000)
    temperature: float | None = Field(default=None, ge=-20, le=70)
    humidity: float | None = Field(default=None, ge=0, le=100)
    ph: float | None = Field(default=None, ge=3, le=11)
    rainfall: float | None = Field(default=None, ge=0, le=10000)


class CropRecommendationOut(ORMModel):
    id: int
    land_id: int
    recommended_crops: dict[str, Any]
    model_name: str
    model_accuracy: float | None
    created_at: datetime


class SuitabilityCreate(BaseModel):
    crop_name: str | None = Field(default=None, max_length=100)
    use_latest_recommendation: bool = True


class SuitabilityOut(ORMModel):
    id: int
    land_id: int
    crop_name: str
    overall_score: float
    category: str
    soil_score: float
    climate_score: float
    water_score: float
    limitations: dict[str, Any] | None
    improvements: dict[str, Any] | None
    result_json: dict[str, Any] | None
    created_at: datetime


# ---------------------------------------------------------------------------
# Weather, dashboard, history, reports, guidance
# ---------------------------------------------------------------------------
class WeatherOut(BaseModel):
    source: str
    fetched_at: datetime
    temperature: float
    humidity: float
    precipitation: float
    rainfall_past_7_days: float
    rainfall_forecast_7_days: float
    weather_code: int
    wind_speed: float
    daily_dates: list[str]
    daily_rainfall: list[float]
    note_en: str
    note_ta: str


class DashboardOut(BaseModel):
    total_lands: int
    completed_assessments: int
    latest_soil: dict[str, Any] | None
    latest_water: dict[str, Any] | None
    latest_suitability: dict[str, Any] | None
    recommended_crops: list[dict[str, Any]]
    recent_assessments: list[dict[str, Any]]
    lands: list[dict[str, Any]]
    weather: WeatherOut | None
    weather_error: dict[str, str] | None
    suggestions: list[dict[str, str]]


class HistoryItem(BaseModel):
    id: int
    land_id: int
    land_name: str
    type: str
    title_en: str
    title_ta: str
    summary_en: str
    summary_ta: str
    created_at: datetime


class ReportCreate(BaseModel):
    language: Language = "en"


class ReportOut(ORMModel):
    id: int
    land_id: int
    language: str
    report_type: str
    created_at: datetime


class GuidanceItem(BaseModel):
    key: str
    title_en: str
    title_ta: str
    body_en: str
    body_ta: str
    reference_en: str
    reference_ta: str


class GuidanceOut(BaseModel):
    items: list[GuidanceItem]
    notice_en: str
    notice_ta: str
