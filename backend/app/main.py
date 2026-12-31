"""FastAPI application entry point."""

from __future__ import annotations

import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import text

from .config import settings
from .database import engine
from .routers import auth, climate, crops, dashboard, guidance, history, lands, meta, plants, reports, soil, suitability, water
from .services.ml import ModelUnavailable, model_info
from .services.plant_catalog import seed_plants

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("agriculture")


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Convenience for local development; production uses Alembic migrations.
    try:
        from .database import Base
        from . import models  # noqa: F401

        Base.metadata.create_all(bind=engine)
        with engine.begin() as connection:
            seeded = seed_plants(connection)
        logger.info("Database tables verified; plant catalog seeded: %s entries.", seeded)
    except Exception as exc:  # pragma: no cover - startup diagnostics
        logger.warning("Could not verify database tables: %s", exc)
    try:
        info = model_info()
        logger.info("ML model loaded: %s with %s crops", info["model_name"], info["class_count"])
    except ModelUnavailable as exc:
        logger.warning("ML model not available: %s", exc)
    yield


app = FastAPI(
    title=settings.app_name,
    version=settings.version,
    description=(
        "AI-powered agricultural land suitability and resource assessment platform. "
        "Supports Tamil and English, real Random Forest crop prediction, rule-based land suitability, "
        "GIS land records, weather data and bilingual PDF reports."
    ),
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_origin_regex=r"https://.*\.railway\.app",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError) -> JSONResponse:
    errors = []
    for error in exc.errors():
        errors.append(
            {
                "field": ".".join(str(part) for part in error.get("loc", []) if part != "body"),
                "message": error.get("msg", "Invalid value"),
                "type": error.get("type", "value_error"),
            }
        )
    return JSONResponse(
        status_code=422,
        content={
            "detail": {
                "code": "VALIDATION_ERROR",
                "message": "Some fields are invalid. Please check the form.",
                "errors": errors,
            }
        },
    )


@app.get("/", tags=["Health"])
def root() -> dict:
    return {
        "name": settings.app_name,
        "version": settings.version,
        "docs": "/docs",
        "health": "/api/health",
    }


@app.get("/api/health", tags=["Health"])
def health() -> dict:
    database_ok = True
    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))
    except Exception:
        database_ok = False

    try:
        info = model_info()
        model_status = {"available": True, "classes": info["class_count"], "accuracy": info["metrics"]["accuracy"]}
    except ModelUnavailable:
        model_status = {"available": False, "classes": 0, "accuracy": None}

    return {
        "status": "ok" if database_ok else "degraded",
        "database": "ok" if database_ok else "unavailable",
        "model": model_status,
        "environment": settings.environment,
    }


for router in (
    auth.router,
    lands.router,
    soil.router,
    climate.router,
    water.router,
    crops.router,
    plants.router,
    suitability.router,
    dashboard.router,
    history.router,
    reports.router,
    guidance.router,
    meta.router,
):
    app.include_router(router, prefix="/api")
