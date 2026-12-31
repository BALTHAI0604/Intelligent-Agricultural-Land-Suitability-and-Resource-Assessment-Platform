"""Tests for the expandable bilingual plant catalog and hybrid recommendation engine."""

from __future__ import annotations

import pytest

from app.services.plant_catalog import CATEGORY_ORDER, seed_plants


@pytest.fixture()
def seeded_engine(db_engine):
    with db_engine.begin() as connection:
        seed_plants(connection)
    return db_engine


def _setup_land_and_assessments(client, headers, soil_data, climate_data, land_data=None):
    land_payload = {
        "land_name": "Test Plot",
        "state": "Tamil Nadu",
        "district": "Thanjavur",
        "taluk": "Kumbakonam",
        "village": "Kumbakonam",
        "latitude": 10.96,
        "longitude": 79.38,
        "land_area": 2.0,
        "area_unit": "acres",
        "soil_type": "Alluvial",
        "irrigation_source": "Canal",
        "land_slope": 1.0,
        "elevation": 30.0,
    }
    if land_data:
        land_payload.update(land_data)
    land = client.post("/api/lands", headers=headers, json=land_payload)
    assert land.status_code == 201, land.text
    land_id = land.json()["id"]
    soil = client.post(f"/api/lands/{land_id}/soil-assessments", headers=headers, json=soil_data)
    assert soil.status_code == 201, soil.text
    climate = client.post(f"/api/lands/{land_id}/climate-assessments", headers=headers, json=climate_data)
    assert climate.status_code == 201, climate.text
    return land_id


def test_catalog_is_expandable_bilingual_and_accurately_labelled(client, seeded_engine):
    response = client.get("/api/plants?limit=300")
    assert response.status_code == 200, response.text
    payload = response.json()
    items = payload["items"]
    assert len(items) == payload["total_plants"] >= 70
    assert payload["total_plants"] == payload["ml_supported_plants"] + payload["rule_based_plants"]
    assert payload["ml_supported_plants"] == 22
    assert payload["rule_based_plants"] >= 45
    assert {item["category"] for item in items} == set(CATEGORY_ORDER)
    keys = [item["plant_key"] for item in items]
    assert len(keys) == len(set(keys))
    for item in items:
        assert item["name_en"] and item["name_ta"] and item["scientific_name"]
        assert item["category_en"] and item["category_ta"]
        assert item["image_url"].startswith("/plants/")
        assert item["data_source_en"] and item["data_source_ta"]
        assert item["guidance_en"] and item["guidance_ta"]
        for band in ("ph", "temp_c", "humidity_pct", "rainfall_mm", "elevation_m"):
            assert len(item[band]) == 4
            assert item[band][0] <= item[band][1] <= item[band][2] <= item[band][3]

    cats = client.get("/api/plants/categories").json()
    assert len(cats["categories"]) == 14
    assert cats["total_plants"] == payload["total_plants"]

    # Search works in English, Tamil and scientific names.
    for term in ("Rice", "நெல்", "Oryza sativa"):
        found = client.get("/api/plants", params={"search": term}).json()
        assert any(item["plant_key"] == "rice" for item in found["items"])


def test_hybrid_recommendations_vary_by_land_conditions_and_do_not_default_to_coffee_apple(
    client, seeded_engine, auth_headers
):
    # Scenario 1: wet irrigated lowland delta (rice belt)
    wet_land = _setup_land_and_assessments(
        client,
        auth_headers,
        soil_data={"nitrogen": 95, "phosphorus": 45, "potassium": 45, "ph": 6.5, "moisture": 55, "soil_type": "Alluvial"},
        climate_data={"temperature": 29, "humidity": 82, "rainfall": 220, "season": "sornavari"},
        land_data={"soil_type": "Alluvial", "irrigation_source": "Canal", "elevation": 25},
    )
    wet = client.post(f"/api/lands/{wet_land}/plant-recommendations", headers=auth_headers, json={})
    assert wet.status_code == 201, wet.text
    wet_items = wet.json()["plants"]
    assert 1 <= len(wet_items) <= 10
    wet_keys = [item["plant_key"] for item in wet_items]
    assert "coffee" not in wet_keys[:3] and "apple" not in wet_keys[:3]

    # Scenario 2: hot dry low-N lowland with only 7-day weather rainfall (4 mm)
    dry_land = _setup_land_and_assessments(
        client,
        auth_headers,
        soil_data={"nitrogen": 12, "phosphorus": 12, "potassium": 15, "ph": 7.9, "moisture": 14, "soil_type": "Sandy loam"},
        climate_data={"temperature": 36, "humidity": 26, "rainfall": 4, "season": "zaid"},
        land_data={"soil_type": "Sandy loam", "irrigation_source": "Borewell", "elevation": 80},
    )
    dry = client.post(f"/api/lands/{dry_land}/plant-recommendations", headers=auth_headers, json={})
    assert dry.status_code == 201, dry.text
    dry_items = dry.json()["plants"]
    assert 1 <= len(dry_items) <= 10
    dry_keys = [item["plant_key"] for item in dry_items]
    assert "coffee" not in dry_keys and "apple" not in dry_keys
    assert set(wet_keys) != set(dry_keys)
    assert dry.json()["rainfall_period_note"] is not None

    # Scenario 3: cool high-elevation laterite hills (plantation/spice belt)
    hill_land = _setup_land_and_assessments(
        client,
        auth_headers,
        soil_data={"nitrogen": 80, "phosphorus": 30, "potassium": 55, "ph": 5.6, "moisture": 60, "soil_type": "Laterite"},
        climate_data={"temperature": 19, "humidity": 78, "rainfall": 180, "season": "kharif"},
        land_data={"soil_type": "Laterite", "irrigation_source": "Rainwater", "elevation": 1150, "land_slope": 8},
    )
    hill = client.post(f"/api/lands/{hill_land}/plant-recommendations", headers=auth_headers, json={})
    assert hill.status_code == 201, hill.text
    hill_keys = [item["plant_key"] for item in hill.json()["plants"]]
    assert hill_keys != wet_keys and hill_keys != dry_keys

    # Method labelling honesty: rule-only plants never claim ML, ML probabilities only for 22 classes.
    for item in wet_items + dry_items + hill.json()["plants"]:
        assert item["method"] in ("ml+rule", "rule")
        if item["method"] == "ml+rule":
            assert item["ml_supported"] is True
            assert item["ml_used_in_ranking"] is True
        if not item["ml_supported"]:
            assert item["method"] == "rule"
            assert item["ml_probability_percent"] is None
        assert item["name_en"] and item["name_ta"]
        assert item["reason_en"] and item["reason_ta"]
        assert item["season_en"] and item["season_ta"]
        assert item["water_en"] and item["water_ta"]
        assert item["guidance_en"] and item["guidance_ta"]


def test_specific_plant_suitability_check_and_language_independence(client, seeded_engine, auth_headers):
    land_id = _setup_land_and_assessments(
        client,
        auth_headers,
        soil_data={"nitrogen": 90, "phosphorus": 42, "potassium": 43, "ph": 6.5, "moisture": 45, "soil_type": "Alluvial"},
        climate_data={"temperature": 28.5, "humidity": 78, "rainfall": 180, "season": "sornavari"},
    )
    first = client.post(f"/api/lands/{land_id}/plant-recommendations", headers=auth_headers, json={})
    assert first.status_code == 201, first.text
    ml_keys = [p["plant_key"] for p in first.json()["plants"] if p["ml_supported"]]
    rule_keys = [p["plant_key"] for p in first.json()["plants"] if not p["ml_supported"]]
    assert ml_keys, "Expected at least one ML-supported suitable plant"
    assert rule_keys, "Expected at least one rule-based suitable plant"

    # Check one ML plant and one rule-only plant explicitly.
    for key in (ml_keys[0], rule_keys[0]):
        check = client.post(f"/api/lands/{land_id}/plants/{key}/suitability", headers=auth_headers, json={})
        assert check.status_code == 200, check.text
        body = check.json()
        assert body["plant_key"] == key
        assert body["is_suitable"] is True
        assert isinstance(body["suitability_score"], (int, float))
        assert body["method"] in ("ml+rule", "rule")

    # An extreme mismatch should be flagged as not suitable with limiting factors.
    mismatch = client.post(
        f"/api/lands/{land_id}/plants/apple/suitability",
        headers=auth_headers,
        json={"temperature": 42, "humidity": 10, "ph": 9.2, "rainfall": 2},
    )
    assert mismatch.status_code == 200, mismatch.text
    assert mismatch.json()["is_suitable"] is False
    assert len(mismatch.json()["limiting_factors"]) > 0

    # Results are language-neutral: en/ta labels come together; no language query param changes ranking.
    second = client.post(f"/api/lands/{land_id}/plant-recommendations", headers=auth_headers, json={})
    assert [p["plant_key"] for p in first.json()["plants"]] == [p["plant_key"] for p in second.json()["plants"]]

    # Legacy endpoints remain intact for existing dashboard/report modules.
    assert client.get("/api/crops/catalog").status_code == 200
    assert client.get("/api/model-info").status_code == 200
