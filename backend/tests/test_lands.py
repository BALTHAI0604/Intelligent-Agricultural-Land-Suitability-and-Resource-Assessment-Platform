from __future__ import annotations

from tests.conftest import unique_email


def test_land_crud(client, auth_headers, land):
    assert land["land_name"] == "River Field"
    listing = client.get("/api/lands", headers=auth_headers)
    assert listing.status_code == 200
    assert len(listing.json()) == 1

    update = client.put(
        f"/api/lands/{land['id']}",
        headers=auth_headers,
        json={"land_name": "Updated Field", "land_area": 3.0},
    )
    assert update.status_code == 200
    assert update.json()["land_name"] == "Updated Field"
    assert update.json()["land_area"] == 3.0

    deleted = client.delete(f"/api/lands/{land['id']}", headers=auth_headers)
    assert deleted.status_code == 200
    assert client.get("/api/lands", headers=auth_headers).json() == []


def test_land_records_are_isolated_between_users(client, auth_headers, land):
    other = client.post(
        "/api/auth/register",
        json={
            "full_name": "Other Farmer",
            "email": unique_email("other"),
            "mobile_number": "9876509999",
            "district": "Salem",
            "village": "Attur",
            "password": "Secure123",
            "confirm_password": "Secure123",
            "preferred_language": "en",
        },
    )
    other_headers = {"Authorization": f"Bearer {other.json()['access_token']}"}

    assert client.get("/api/lands", headers=other_headers).json() == []
    response = client.get(f"/api/lands/{land['id']}", headers=other_headers)
    assert response.status_code == 404
    assert client.put(f"/api/lands/{land['id']}", headers=other_headers, json={"land_name": "Hack"}).status_code == 404
    assert client.delete(f"/api/lands/{land['id']}", headers=other_headers).status_code == 404


def test_invalid_coordinates_rejected(client, auth_headers):
    response = client.post(
        "/api/lands",
        headers=auth_headers,
        json={
            "land_name": "Bad GPS",
            "state": "Tamil Nadu",
            "district": "Thanjavur",
            "taluk": "Kumbakonam",
            "village": "Kumbakonam",
            "latitude": 120,
            "longitude": 300,
            "land_area": 1,
            "area_unit": "acres",
            "soil_type": "Sandy",
            "irrigation_source": "Borewell",
        },
    )
    assert response.status_code == 422
    assert response.json()["detail"]["code"] == "VALIDATION_ERROR"
