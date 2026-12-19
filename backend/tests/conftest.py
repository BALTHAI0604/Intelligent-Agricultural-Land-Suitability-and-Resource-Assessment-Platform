from __future__ import annotations

import uuid

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.database import Base, get_db
from app.main import app


@pytest.fixture()
def db_engine():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(bind=engine)
    yield engine
    Base.metadata.drop_all(bind=engine)
    engine.dispose()


@pytest.fixture()
def client(db_engine):
    TestingSession = sessionmaker(bind=db_engine, autoflush=False, expire_on_commit=False)

    def override_get_db():
        db = TestingSession()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    # Note: not using the context manager avoids running the production lifespan.
    test_client = TestClient(app)
    yield test_client
    app.dependency_overrides.clear()


def unique_email(prefix: str = "farmer") -> str:
    return f"{prefix}-{uuid.uuid4().hex[:10]}@example.com"


@pytest.fixture()
def farmer(client):
    email = unique_email()
    response = client.post(
        "/api/auth/register",
        json={
            "full_name": "Muthu Kumar",
            "email": email,
            "mobile_number": "9876543210",
            "district": "Thanjavur",
            "village": "Kumbakonam",
            "password": "Farmer123",
            "confirm_password": "Farmer123",
            "preferred_language": "ta",
        },
    )
    assert response.status_code == 201, response.text
    data = response.json()
    return {"token": data["access_token"], "user": data["user"], "email": email}


@pytest.fixture()
def auth_headers(farmer):
    return {"Authorization": f"Bearer {farmer['token']}"}


@pytest.fixture()
def land(client, auth_headers):
    response = client.post(
        "/api/lands",
        headers=auth_headers,
        json={
            "land_name": "River Field",
            "state": "Tamil Nadu",
            "district": "Thanjavur",
            "taluk": "Kumbakonam",
            "village": "Kumbakonam",
            "latitude": 10.96,
            "longitude": 79.38,
            "land_area": 2.5,
            "area_unit": "acres",
            "soil_type": "Alluvial",
            "irrigation_source": "Canal",
            "previous_crop": "rice",
            "land_slope": 1.5,
            "elevation": 30,
        },
    )
    assert response.status_code == 201, response.text
    return response.json()


def add_full_assessment(client, headers, land_id: int) -> dict:
    soil = client.post(
        f"/api/lands/{land_id}/soil-assessments",
        headers=headers,
        json={
            "nitrogen": 90,
            "phosphorus": 42,
            "potassium": 43,
            "ph": 6.5,
            "moisture": 45,
            "soil_type": "Alluvial",
            "organic_carbon": 0.6,
        },
    )
    assert soil.status_code == 201, soil.text
    climate = client.post(
        f"/api/lands/{land_id}/climate-assessments",
        headers=headers,
        json={
            "temperature": 28.5,
            "humidity": 78,
            "rainfall": 180,
            "season": "sornavari",
            "weather_source": "Manual entry by farmer",
        },
    )
    assert climate.status_code == 201, climate.text
    water = client.post(
        f"/api/lands/{land_id}/water-assessments",
        headers=headers,
        json={
            "water_availability": "adequate",
            "irrigation_source": "Canal",
            "rainfall": 180,
            "soil_moisture": 45,
            "irrigation_method": "flood",
            "water_quantity_liters": 50000,
        },
    )
    assert water.status_code == 201, water.text
    rec = client.post(f"/api/lands/{land_id}/crop-recommendations", headers=headers, json={})
    assert rec.status_code == 201, rec.text
    suit = client.post(f"/api/lands/{land_id}/suitability-assessments", headers=headers, json={})
    assert suit.status_code == 201, suit.text
    return {
        "soil": soil.json(),
        "climate": climate.json(),
        "water": water.json(),
        "recommendation": rec.json(),
        "suitability": suit.json(),
    }
