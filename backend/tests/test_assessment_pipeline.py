from __future__ import annotations

import os

import pytest

from tests.conftest import add_full_assessment


def test_soil_climate_water_rules(client, auth_headers, land):
    soil = client.post(
        f"/api/lands/{land['id']}/soil-assessments",
        headers=auth_headers,
        json={
            "nitrogen": 200,
            "phosphorus": 8,
            "potassium": 90,
            "ph": 5.2,
            "moisture": 18,
            "soil_type": "Red loam",
            "organic_carbon": 0.3,
        },
    )
    assert soil.status_code == 201
    body = soil.json()
    assert body["fertility_class"] == "low"
    deficiencies = {d["key"] for d in body["result_json"]["deficiencies"]}
    assert {"N", "P", "K", "OC"}.issubset(deficiencies)
    assert body["result_json"]["ph"]["level"] == "acidic"

    climate = client.post(
        f"/api/lands/{land['id']}/climate-assessments",
        headers=auth_headers,
        json={
            "temperature": 41,
            "humidity": 90,
            "rainfall": 60,
            "season": "summer",
            "weather_source": "Manual entry by farmer",
        },
    )
    assert climate.status_code == 201
    warnings = {w["key"] for w in climate.json()["result_json"]["warnings"]}
    assert {"heat", "humidity", "low_rain"}.issubset(warnings)

    water = client.post(
        f"/api/lands/{land['id']}/water-assessments",
        headers=auth_headers,
        json={
            "water_availability": "scarce",
            "irrigation_source": "Rainwater",
            "rainfall": 60,
            "soil_moisture": 15,
            "irrigation_method": "rainfed",
        },
    )
    assert water.status_code == 201
    assert water.json()["risk_level"] == "high"


def test_crop_prediction_and_suitability(client, auth_headers, land):
    results = add_full_assessment(client, auth_headers, land["id"])

    crops = results["recommendation"]["recommended_crops"]["crops"]
    assert len(crops) == 3
    assert all(0 <= crop["score"] <= 1 for crop in crops)
    assert sum(crop["score"] for crop in crops) <= 1.01
    assert crops[0]["name_ta"]
    assert crops[0]["name_en"]
    assert crops[0]["score"] >= crops[1]["score"] >= crops[2]["score"]

    suit = results["suitability"]
    assert 0 <= suit["overall_score"] <= 100
    assert suit["category"] in {"S1", "S2", "S3", "N"}
    assert 0 <= suit["soil_score"] <= 100
    assert 0 <= suit["climate_score"] <= 100
    assert 0 <= suit["water_score"] <= 100
    assert suit["result_json"]["method"]["en"]
    assert suit["result_json"]["profile_used"]
    assert suit["limitations"] is not None


def test_prediction_requires_data(client, auth_headers, land):
    response = client.post(f"/api/lands/{land['id']}/crop-recommendations", headers=auth_headers, json={})
    assert response.status_code == 400
    assert response.json()["detail"]["code"] == "MISSING_FEATURES"


def test_suitability_requires_soil_and_climate(client, auth_headers, land):
    response = client.post(f"/api/lands/{land['id']}/suitability-assessments", headers=auth_headers, json={})
    assert response.status_code == 400
    assert response.json()["detail"]["code"] == "MISSING_ASSESSMENT"


def test_model_metadata_is_real():
    from app.services.ml import model_info

    info = model_info()
    assert info["class_count"] == 22
    assert 0.5 < info["metrics"]["accuracy"] <= 1.0
    assert len(info["confusion_matrix"]["matrix"]) == 22
    assert info["dataset"]["rows_total"] == 2200
    assert info["classes"]


def test_unsupported_crop_is_rejected(client, auth_headers, land):
    client.post(
        f"/api/lands/{land['id']}/soil-assessments",
        headers=auth_headers,
        json={"nitrogen": 90, "phosphorus": 42, "potassium": 43, "ph": 6.5, "moisture": 45, "soil_type": "Alluvial"},
    )
    client.post(
        f"/api/lands/{land['id']}/climate-assessments",
        headers=auth_headers,
        json={"temperature": 28, "humidity": 78, "rainfall": 180, "weather_source": "Manual entry by farmer"},
    )
    response = client.post(
        f"/api/lands/{land['id']}/suitability-assessments",
        headers=auth_headers,
        json={"crop_name": "groundnut"},
    )
    assert response.status_code == 400
    assert response.json()["detail"]["code"] == "UNSUPPORTED_CROP"


def test_history_and_dashboard(client, auth_headers, land):
    empty = client.get("/api/dashboard", headers=auth_headers)
    assert empty.status_code == 200
    # A land exists but no assessments yet.
    assert empty.json()["total_lands"] == 1
    assert empty.json()["completed_assessments"] == 0
    assert empty.json()["recent_assessments"] == []

    add_full_assessment(client, auth_headers, land["id"])

    dashboard = client.get("/api/dashboard", headers=auth_headers)
    assert dashboard.status_code == 200
    data = dashboard.json()
    assert data["total_lands"] == 1
    assert data["completed_assessments"] == 5
    assert data["latest_soil"]["fertility_score"] > 0
    assert data["latest_water"]["score"] > 0
    assert data["latest_suitability"]["category"] in {"S1", "S2", "S3", "N"}
    assert len(data["recommended_crops"]) == 3

    history = client.get("/api/history", headers=auth_headers)
    assert history.status_code == 200
    types = {item["type"] for item in history.json()}
    assert {"soil", "climate", "water", "crops", "suitability"}.issubset(types)
    assert all(item["title_ta"] for item in history.json())


def test_history_item_delete_and_ownership(client, auth_headers, land):
    results = add_full_assessment(client, auth_headers, land["id"])
    soil_id = results["soil"]["id"]

    other_email = f"other-{soil_id}-{land['id']}@example.com"
    other = client.post(
        "/api/auth/register",
        json={
            "full_name": "Other Farmer",
            "email": other_email,
            "mobile_number": "9876543211",
            "district": "Madurai",
            "village": "Melur",
            "password": "Farmer123",
            "confirm_password": "Farmer123",
            "preferred_language": "en",
        },
    )
    assert other.status_code == 201, other.text
    other_headers = {"Authorization": f"Bearer {other.json()['access_token']}"}

    denied = client.delete(f"/api/history/soil/{soil_id}", headers=other_headers)
    assert denied.status_code == 404

    deleted = client.delete(f"/api/history/soil/{soil_id}", headers=auth_headers)
    assert deleted.status_code == 204

    history = client.get("/api/history", headers=auth_headers).json()
    assert all(not (item["type"] == "soil" and item["id"] == soil_id) for item in history)

    unknown = client.delete("/api/history/unknown/1", headers=auth_headers)
    assert unknown.status_code == 404


def test_report_creation_and_listing(client, auth_headers, land):
    add_full_assessment(client, auth_headers, land["id"])
    created = client.post(
        f"/api/lands/{land['id']}/reports",
        headers=auth_headers,
        json={"language": "ta"},
    )
    assert created.status_code == 201, created.text
    report = created.json()
    assert report["language"] == "ta"

    listing = client.get("/api/reports", headers=auth_headers)
    assert listing.status_code == 200
    assert len(listing.json()) == 1
    assert listing.json()[0]["id"] == report["id"]


@pytest.mark.skipif(os.environ.get("RUN_PDF_TEST") != "1", reason="PDF browser test is opt-in")
def test_pdf_download(client, auth_headers, land):
    add_full_assessment(client, auth_headers, land["id"])
    report = client.post(f"/api/lands/{land['id']}/reports", headers=auth_headers, json={"language": "ta"}).json()
    response = client.get(f"/api/reports/{report['id']}/download", headers=auth_headers)
    assert response.status_code == 200
    assert response.headers["content-type"] == "application/pdf"
    assert response.content.startswith(b"%PDF")
    assert len(response.content) > 10000
