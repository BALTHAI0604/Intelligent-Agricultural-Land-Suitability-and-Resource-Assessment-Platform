from __future__ import annotations

from tests.conftest import unique_email


def test_register_login_and_me(client):
    email = unique_email("auth")
    payload = {
        "full_name": "Lakshmi Devi",
        "email": email,
        "mobile_number": "9876501234",
        "district": "Madurai",
        "village": "Melur",
        "password": "Secure123",
        "confirm_password": "Secure123",
        "preferred_language": "ta",
    }
    response = client.post("/api/auth/register", json=payload)
    assert response.status_code == 201
    body = response.json()
    assert body["user"]["email"] == email
    assert body["user"]["preferred_language"] == "ta"
    assert "hashed_password" not in body["user"]
    token = body["access_token"]

    me = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me.status_code == 200
    assert me.json()["full_name"] == "Lakshmi Devi"

    login = client.post("/api/auth/login", json={"email": email, "password": "Secure123"})
    assert login.status_code == 200
    assert login.json()["access_token"]


def test_duplicate_email_and_wrong_password(client):
    email = unique_email("duplicate")
    payload = {
        "full_name": "Test User",
        "email": email,
        "mobile_number": "9876501235",
        "district": "Erode",
        "village": "Bhavani",
        "password": "Secure123",
        "confirm_password": "Secure123",
        "preferred_language": "en",
    }
    assert client.post("/api/auth/register", json=payload).status_code == 201
    duplicate = client.post("/api/auth/register", json=payload)
    assert duplicate.status_code == 409
    assert duplicate.json()["detail"]["code"] == "EMAIL_EXISTS"

    wrong = client.post("/api/auth/login", json={"email": email, "password": "Wrong123"})
    assert wrong.status_code == 401
    assert wrong.json()["detail"]["code"] == "INVALID_CREDENTIALS"


def test_validation_errors_are_structured(client):
    response = client.post(
        "/api/auth/register",
        json={
            "full_name": "A",
            "email": "not-an-email",
            "mobile_number": "12",
            "district": "X",
            "village": "Y",
            "password": "weak",
            "confirm_password": "different",
            "preferred_language": "ta",
        },
    )
    assert response.status_code == 422
    detail = response.json()["detail"]
    assert detail["code"] == "VALIDATION_ERROR"
    assert len(detail["errors"]) >= 3


def test_profile_and_language_preferences(client, auth_headers):
    profile = client.put(
        "/api/auth/profile",
        headers=auth_headers,
        json={"full_name": "Updated Farmer", "village": "New Village"},
    )
    assert profile.status_code == 200
    assert profile.json()["full_name"] == "Updated Farmer"

    pref = client.put("/api/auth/preferences", headers=auth_headers, json={"language": "en"})
    assert pref.status_code == 200
    assert pref.json()["preferred_language"] == "en"

    me = client.get("/api/auth/me", headers=auth_headers)
    assert me.json()["preferred_language"] == "en"


def test_protected_route_requires_token(client):
    response = client.get("/api/lands")
    assert response.status_code == 401
