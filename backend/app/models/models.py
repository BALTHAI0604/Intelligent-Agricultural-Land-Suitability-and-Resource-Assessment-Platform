"""SQLAlchemy ORM models."""

from __future__ import annotations

from datetime import datetime, timezone

from sqlalchemy import (
    JSON,
    Boolean,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from ..database import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class TimestampMixin:
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )


class User(TimestampMixin, Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    full_name: Mapped[str] = mapped_column(String(120), nullable=False)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True, nullable=False)
    mobile_number: Mapped[str] = mapped_column(String(20), nullable=False)
    state: Mapped[str] = mapped_column(String(100), default="Tamil Nadu", nullable=False)
    district: Mapped[str] = mapped_column(String(100), nullable=False)
    village: Mapped[str] = mapped_column(String(100), nullable=False)
    hashed_password: Mapped[str] = mapped_column(String(255), nullable=False)
    preferred_language: Mapped[str] = mapped_column(String(5), default="ta", nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    lands = relationship("Land", back_populates="owner", cascade="all, delete-orphan")
    preferences = relationship(
        "UserPreference", back_populates="user", cascade="all, delete-orphan", uselist=False
    )


class UserPreference(TimestampMixin, Base):
    __tablename__ = "user_preferences"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    language: Mapped[str] = mapped_column(String(5), default="ta", nullable=False)
    extra: Mapped[dict | None] = mapped_column(JSON, nullable=True)

    user = relationship("User", back_populates="preferences")


class Land(TimestampMixin, Base):
    __tablename__ = "lands"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    land_name: Mapped[str] = mapped_column(String(120), nullable=False)
    state: Mapped[str] = mapped_column(String(100), default="Tamil Nadu", nullable=False)
    district: Mapped[str] = mapped_column(String(100), nullable=False)
    taluk: Mapped[str] = mapped_column(String(100), nullable=False)
    village: Mapped[str] = mapped_column(String(100), nullable=False)
    latitude: Mapped[float] = mapped_column(Float, nullable=False)
    longitude: Mapped[float] = mapped_column(Float, nullable=False)
    land_area: Mapped[float] = mapped_column(Float, nullable=False)
    area_unit: Mapped[str] = mapped_column(String(20), default="acres", nullable=False)
    soil_type: Mapped[str] = mapped_column(String(50), nullable=False)
    irrigation_source: Mapped[str] = mapped_column(String(50), nullable=False)
    previous_crop: Mapped[str | None] = mapped_column(String(100), nullable=True)
    land_slope: Mapped[float | None] = mapped_column(Float, nullable=True)
    elevation: Mapped[float | None] = mapped_column(Float, nullable=True)
    boundary_geojson: Mapped[dict | None] = mapped_column(JSON, nullable=True)

    owner = relationship("User", back_populates="lands")
    soil_assessments = relationship("SoilAssessment", back_populates="land", cascade="all, delete-orphan")
    climate_assessments = relationship("ClimateAssessment", back_populates="land", cascade="all, delete-orphan")
    water_assessments = relationship("WaterAssessment", back_populates="land", cascade="all, delete-orphan")
    crop_recommendations = relationship("CropRecommendation", back_populates="land", cascade="all, delete-orphan")
    suitability_assessments = relationship("SuitabilityAssessment", back_populates="land", cascade="all, delete-orphan")
    reports = relationship("Report", back_populates="land", cascade="all, delete-orphan")


class SoilAssessment(TimestampMixin, Base):
    __tablename__ = "soil_assessments"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    land_id: Mapped[int] = mapped_column(ForeignKey("lands.id", ondelete="CASCADE"), index=True, nullable=False)
    nitrogen: Mapped[float] = mapped_column(Float, nullable=False)
    phosphorus: Mapped[float] = mapped_column(Float, nullable=False)
    potassium: Mapped[float] = mapped_column(Float, nullable=False)
    ph: Mapped[float] = mapped_column(Float, nullable=False)
    moisture: Mapped[float] = mapped_column(Float, nullable=False)
    soil_type: Mapped[str] = mapped_column(String(50), nullable=False)
    organic_carbon: Mapped[float | None] = mapped_column(Float, nullable=True)
    fertility_score: Mapped[float] = mapped_column(Float, nullable=False)
    fertility_class: Mapped[str] = mapped_column(String(30), nullable=False)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    result_json: Mapped[dict | None] = mapped_column(JSON, nullable=True)

    land = relationship("Land", back_populates="soil_assessments")


class ClimateAssessment(TimestampMixin, Base):
    __tablename__ = "climate_assessments"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    land_id: Mapped[int] = mapped_column(ForeignKey("lands.id", ondelete="CASCADE"), index=True, nullable=False)
    temperature: Mapped[float] = mapped_column(Float, nullable=False)
    humidity: Mapped[float] = mapped_column(Float, nullable=False)
    rainfall: Mapped[float] = mapped_column(Float, nullable=False)
    season: Mapped[str | None] = mapped_column(String(50), nullable=True)
    weather_source: Mapped[str] = mapped_column(String(100), nullable=False)
    is_manual: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    fetched_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    result_json: Mapped[dict | None] = mapped_column(JSON, nullable=True)

    land = relationship("Land", back_populates="climate_assessments")


class WaterAssessment(TimestampMixin, Base):
    __tablename__ = "water_assessments"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    land_id: Mapped[int] = mapped_column(ForeignKey("lands.id", ondelete="CASCADE"), index=True, nullable=False)
    water_availability: Mapped[str] = mapped_column(String(30), nullable=False)
    irrigation_source: Mapped[str] = mapped_column(String(50), nullable=False)
    rainfall: Mapped[float] = mapped_column(Float, nullable=False)
    soil_moisture: Mapped[float] = mapped_column(Float, nullable=False)
    irrigation_method: Mapped[str | None] = mapped_column(String(50), nullable=True)
    water_quantity_liters: Mapped[float | None] = mapped_column(Float, nullable=True)
    score: Mapped[float] = mapped_column(Float, nullable=False)
    risk_level: Mapped[str] = mapped_column(String(30), nullable=False)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    result_json: Mapped[dict | None] = mapped_column(JSON, nullable=True)

    land = relationship("Land", back_populates="water_assessments")


class CropRecommendation(TimestampMixin, Base):
    __tablename__ = "crop_recommendations"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    land_id: Mapped[int] = mapped_column(ForeignKey("lands.id", ondelete="CASCADE"), index=True, nullable=False)
    nitrogen: Mapped[float] = mapped_column(Float, nullable=False)
    phosphorus: Mapped[float] = mapped_column(Float, nullable=False)
    potassium: Mapped[float] = mapped_column(Float, nullable=False)
    temperature: Mapped[float] = mapped_column(Float, nullable=False)
    humidity: Mapped[float] = mapped_column(Float, nullable=False)
    ph: Mapped[float] = mapped_column(Float, nullable=False)
    rainfall: Mapped[float] = mapped_column(Float, nullable=False)
    recommended_crops: Mapped[dict] = mapped_column(JSON, nullable=False)
    model_name: Mapped[str] = mapped_column(String(100), default="RandomForestClassifier", nullable=False)
    model_accuracy: Mapped[float | None] = mapped_column(Float, nullable=True)
    note: Mapped[str | None] = mapped_column(Text, nullable=True)

    land = relationship("Land", back_populates="crop_recommendations")


class SuitabilityAssessment(TimestampMixin, Base):
    __tablename__ = "suitability_assessments"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    land_id: Mapped[int] = mapped_column(ForeignKey("lands.id", ondelete="CASCADE"), index=True, nullable=False)
    crop_name: Mapped[str] = mapped_column(String(100), nullable=False)
    overall_score: Mapped[float] = mapped_column(Float, nullable=False)
    category: Mapped[str] = mapped_column(String(10), nullable=False)
    soil_score: Mapped[float] = mapped_column(Float, nullable=False)
    climate_score: Mapped[float] = mapped_column(Float, nullable=False)
    water_score: Mapped[float] = mapped_column(Float, nullable=False)
    limitations: Mapped[dict | None] = mapped_column(JSON, nullable=True)
    improvements: Mapped[dict | None] = mapped_column(JSON, nullable=True)
    result_json: Mapped[dict | None] = mapped_column(JSON, nullable=True)

    land = relationship("Land", back_populates="suitability_assessments")


class Plant(TimestampMixin, Base):
    """Expandable bilingual plant catalog with documented agronomic ranges."""

    __tablename__ = "plants"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    plant_key: Mapped[str] = mapped_column(String(100), unique=True, index=True, nullable=False)
    name_en: Mapped[str] = mapped_column(String(150), nullable=False)
    name_ta: Mapped[str] = mapped_column(String(200), nullable=False)
    scientific_name: Mapped[str] = mapped_column(String(150), nullable=False)
    category: Mapped[str] = mapped_column(String(50), index=True, nullable=False)
    description_en: Mapped[str] = mapped_column(Text, nullable=False)
    description_ta: Mapped[str] = mapped_column(Text, nullable=False)
    soil_en: Mapped[str] = mapped_column(Text, nullable=False)
    soil_ta: Mapped[str] = mapped_column(Text, nullable=False)
    soil_types: Mapped[list] = mapped_column(JSON, nullable=False, default=list)
    ph: Mapped[list] = mapped_column(JSON, nullable=False)
    temp_c: Mapped[list] = mapped_column(JSON, nullable=False)
    humidity_pct: Mapped[list] = mapped_column(JSON, nullable=False)
    rainfall_mm: Mapped[list] = mapped_column(JSON, nullable=False)
    nutrients: Mapped[dict] = mapped_column(JSON, nullable=False)
    water_need: Mapped[str] = mapped_column(String(30), nullable=False)
    water_mm: Mapped[int] = mapped_column(Integer, nullable=False)
    water_en: Mapped[str] = mapped_column(Text, nullable=False)
    water_ta: Mapped[str] = mapped_column(Text, nullable=False)
    season_en: Mapped[str] = mapped_column(Text, nullable=False)
    season_ta: Mapped[str] = mapped_column(Text, nullable=False)
    season_codes: Mapped[list] = mapped_column(JSON, nullable=False, default=list)
    elevation_m: Mapped[list] = mapped_column(JSON, nullable=False)
    slope_max_deg: Mapped[float] = mapped_column(Float, nullable=False)
    guidance_en: Mapped[str] = mapped_column(Text, nullable=False)
    guidance_ta: Mapped[str] = mapped_column(Text, nullable=False)
    data_source_en: Mapped[str] = mapped_column(Text, nullable=False)
    data_source_ta: Mapped[str] = mapped_column(Text, nullable=False)
    ml_supported: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)


class Report(TimestampMixin, Base):
    __tablename__ = "reports"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    land_id: Mapped[int] = mapped_column(ForeignKey("lands.id", ondelete="CASCADE"), index=True, nullable=False)
    report_type: Mapped[str] = mapped_column(String(50), default="land_assessment", nullable=False)
    language: Mapped[str] = mapped_column(String(5), default="en", nullable=False)
    file_path: Mapped[str | None] = mapped_column(String(500), nullable=True)
    payload_json: Mapped[dict | None] = mapped_column(JSON, nullable=True)

    land = relationship("Land", back_populates="reports")
