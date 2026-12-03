from fastapi.testclient import TestClient
from app.main import app
from app.config import settings
from PIL import Image
import random
import uuid
import io

client = TestClient(app)

def create_authenticated_student():
    email = f"student_{uuid.uuid4().hex[:12]}@example.com"
    client.post("/users/", json={
        "name": "Aluno Teste",
        "email": email,
        "type": "student",
        "password": "initialpassword123"
    })
    login_resp = client.post("/auth/login", data={"username": email, "password": "initialpassword123"})
    token = login_resp.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}
    return email, headers

def test_create_user(monkeypatch):
    monkeypatch.setattr(settings, "ADVISOR_SIGNUP_CODE", "codigo-teste")
    email = f"user_{uuid.uuid4().hex[:12]}@example.com"
    response = client.post("/users/", json={
        "name": "Api User",
        "email": email,
        "type": "advisor",
        "password": "strongpassword123",
        "signup_code": "codigo-teste",
    })
    assert response.status_code == 200
    assert response.json()["email"] == email
    assert "id" in response.json()

def test_read_and_update_user_me():
    email, headers = create_authenticated_student()
    me_resp = client.get("/users/me", headers=headers)
    assert me_resp.status_code == 200
    assert me_resp.json()["email"] == email

    update_resp = client.put("/users/me", headers=headers, json={
        "name": "Aluno Atualizado",
        "phone": "(11) 98765-4321",
    })
    assert update_resp.status_code == 200
    data = update_resp.json()
    assert data["name"] == "Aluno Atualizado"
    assert data["phone"] == "(11) 98765-4321"

    # Senha não muda mais pelo PUT /users/me.
    assert client.put("/users/me", headers=headers, json={"password": "newpassword123"}).status_code == 422

    change = client.post("/auth/change-password", headers=headers, json={
        "current_password": "initialpassword123",
        "new_password": "newpassword123",
    })
    assert change.status_code == 200
    login_new = client.post("/auth/login", data={"username": email, "password": "newpassword123"})
    assert login_new.status_code == 200

def test_avatar_crud_me():
    _, headers = create_authenticated_student()
    fake_image = io.BytesIO()
    Image.new("RGB", (8, 8), "blue").save(fake_image, format="PNG")
    fake_image.seek(0)
    upload_resp = client.post(
        "/users/me/avatar",
        headers=headers,
        files={"file": ("avatar.png", fake_image, "image/png")}
    )
    assert upload_resp.status_code == 200
    assert upload_resp.json()["avatar_path"] is not None

    delete_resp = client.delete("/users/me/avatar", headers=headers)
    assert delete_resp.status_code == 200
    assert delete_resp.json()["avatar_path"] is None

def test_delete_user_me():
    email, headers = create_authenticated_student()
    wrong = client.request("DELETE", "/users/me", headers=headers, json={"password": "errada-123"})
    assert wrong.status_code == 400
    del_resp = client.request("DELETE", "/users/me", headers=headers, json={"password": "initialpassword123"})
    assert del_resp.status_code == 204

    login_resp = client.post("/auth/login", data={"username": email, "password": "initialpassword123"})
    assert login_resp.status_code == 401

def test_complete_tour_is_saved_on_user():
    _, headers = create_authenticated_student()
    me = client.get("/users/me", headers=headers).json()
    assert me["completed_tours"] == []

    resp = client.post("/users/me/tours/student-guidance", headers=headers)
    assert resp.status_code == 200
    assert resp.json()["completed_tours"] == ["student-guidance"]

    resp = client.post("/users/me/tours/student-guidance", headers=headers)
    assert resp.json()["completed_tours"] == ["student-guidance"]

    client.post("/users/me/tours/profile", headers=headers)
    me = client.get("/users/me", headers=headers).json()
    assert me["completed_tours"] == ["student-guidance", "profile"]


def test_complete_tour_rejects_unknown_tour():
    _, headers = create_authenticated_student()
    resp = client.post("/users/me/tours/inexistente", headers=headers)
    assert resp.status_code == 422


def test_complete_tour_requires_auth():
    resp = client.post("/users/me/tours/profile")
    assert resp.status_code == 401
