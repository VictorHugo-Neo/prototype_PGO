"""Regressão das falhas médias da auditoria de segurança (itens 10 a 16)."""
import io
import os
import uuid
from datetime import datetime, timedelta
from unittest.mock import patch

import pytest
from fastapi.testclient import TestClient
from pydantic import ValidationError

from app import deps, models
from app.config import Settings
from app.database import SessionLocal
from app.main import app
from app.routers import attachment as attachment_router

client = TestClient(app)


@pytest.fixture
def db():
    session = SessionLocal()
    yield session
    app.dependency_overrides.clear()
    session.close()


def make_user(db, typ):
    user = models.User(name="U", email=f"{typ.value}_{uuid.uuid4().hex[:10]}@t.com", type=typ, hashed_password="h")
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


@pytest.fixture
def scenario(db):
    advisor = make_user(db, models.TypeUser.ADVISOR)
    student = make_user(db, models.TypeUser.STUDENT)
    guidance = models.Guidance(theme="Tema", advisor_id=advisor.id, student_id=student.id)
    db.add(guidance)
    db.commit()
    db.refresh(guidance)
    advisor_task = models.Task(title="Do orientador", guidance_id=guidance.id, status="pending", creator_id=advisor.id)
    db.add(advisor_task)
    db.commit()
    db.refresh(advisor_task)
    return advisor, student, guidance, advisor_task


def as_user(user):
    app.dependency_overrides[deps.get_current_user] = lambda: user


def upload(task_id, name, content=b"conteudo"):
    return client.post(f"/attachments/task/{task_id}", files={"file": (name, io.BytesIO(content), "application/octet-stream")})


def disk_path(db, attachment_id):
    db.expire_all()
    return db.get(models.Attachment, attachment_id).file_path


# 10. Anexos ------------------------------------------------------------

@pytest.mark.parametrize("name", ["pagina.html", "virus.exe", "script.svg", "sem_extensao", "x.php"])
def test_attachment_rejects_disallowed_types(scenario, name):
    _, student, _, task = scenario
    as_user(student)
    assert upload(task.id, name).status_code == 400


def test_attachment_accepts_document_and_hides_internal_path(db, scenario):
    _, student, _, task = scenario
    as_user(student)
    resp = upload(task.id, "../../../etc/Relatório Final.PDF")
    assert resp.status_code == 200
    body = resp.json()
    assert "file_path" not in body
    assert body["filename"] == "Relatório Final.PDF"
    path = disk_path(db, body["id"])
    try:
        assert path.startswith(os.path.join("static", "uploads")) and path.endswith(".pdf")

        download = client.get(f"/attachments/{body['id']}/download")
        assert download.status_code == 200
        assert download.headers["content-type"] == "application/octet-stream"
        assert download.headers["content-disposition"].startswith("attachment")
        assert download.headers["x-content-type-options"] == "nosniff"
    finally:
        client.delete(f"/attachments/{body['id']}")


def test_attachment_too_large_is_rejected_and_not_kept(scenario):
    _, student, _, task = scenario
    as_user(student)
    before = set(os.listdir(attachment_router.UPLOAD_DIR))
    with patch.object(attachment_router, "MAX_ATTACHMENT_BYTES", 1024):
        resp = upload(task.id, "grande.pdf", b"0" * 4096)
    assert resp.status_code == 413
    assert set(os.listdir(attachment_router.UPLOAD_DIR)) == before


def test_attachment_count_per_task_is_limited(scenario):
    _, student, _, task = scenario
    as_user(student)
    with patch.object(attachment_router, "MAX_ATTACHMENTS_PER_TASK", 1):
        first = upload(task.id, "a.pdf")
        assert first.status_code == 200
        assert upload(task.id, "b.pdf").status_code == 400
    client.delete(f"/attachments/{first.json()['id']}")


# 11. Papéis dentro da orientação ---------------------------------------

def test_student_cannot_delete_or_rewrite_advisor_task(scenario):
    _, student, _, task = scenario
    as_user(student)
    assert client.delete(f"/tasks/{task.id}").status_code == 403
    assert client.put(f"/tasks/{task.id}", json={"title": "Mudei"}).status_code == 403
    # Mover no quadro continua liberado.
    assert client.put(f"/tasks/{task.id}", json={"status": "in_progress"}).status_code == 200
    assert client.patch(f"/tasks/{task.id}/status", json={"status": "completed"}).status_code == 200


def test_student_manages_own_tasks(scenario):
    _, student, guidance, _ = scenario
    as_user(student)
    own = client.post("/tasks/", json={"title": "Minha", "guidance_id": guidance.id}).json()
    assert client.put(f"/tasks/{own['id']}", json={"title": "Minha 2"}).status_code == 200
    assert client.delete(f"/tasks/{own['id']}").status_code == 204


def test_task_status_must_be_a_board_column(scenario):
    advisor, _, _, task = scenario
    as_user(advisor)
    assert client.put(f"/tasks/{task.id}", json={"status": "inventado"}).status_code == 400
    assert client.patch(f"/tasks/{task.id}/status", json={"status": "inventado"}).status_code == 400


def test_meeting_roles(scenario):
    advisor, student, guidance, _ = scenario
    future = (datetime.utcnow() + timedelta(days=3)).isoformat()

    as_user(advisor)
    advisor_meeting = client.post("/meetings/", json={"date": future, "topic": "Do prof", "guidance_id": guidance.id}).json()

    as_user(student)
    mine = client.post("/meetings/", json={"date": future, "topic": "Minha", "guidance_id": guidance.id}).json()
    assert client.patch(f"/meetings/{mine['id']}/status", json={"status": "confirmed"}).status_code == 403
    assert client.put(f"/meetings/{mine['id']}", json={"status": "confirmed"}).status_code == 403
    assert client.put(f"/meetings/{advisor_meeting['id']}", json={"topic": "x"}).status_code == 403
    assert client.delete(f"/meetings/{advisor_meeting['id']}").status_code == 403

    as_user(advisor)
    assert client.patch(f"/meetings/{mine['id']}/status", json={"status": "qualquer"}).status_code == 422
    assert client.patch(f"/meetings/{mine['id']}/status", json={"status": "confirmed"}).status_code == 200

    # Remarcar volta a reunião para pendente.
    as_user(student)
    later = (datetime.utcnow() + timedelta(days=5)).isoformat()
    edited = client.put(f"/meetings/{mine['id']}", json={"date": later})
    assert edited.status_code == 200
    assert edited.json()["status"] == "pending"
    assert client.delete(f"/meetings/{mine['id']}").status_code == 204

    as_user(advisor)
    client.delete(f"/meetings/{advisor_meeting['id']}")


# 12. Vazamento de informação -------------------------------------------

def test_whatsapp_status_hides_infrastructure(scenario):
    advisor, student, _, _ = scenario
    as_user(student)
    assert client.get("/notifications/whatsapp-status").status_code == 403
    as_user(advisor)
    with patch("app.services.whatsapp_client.is_whatsapp_service_online", return_value=False):
        assert client.get("/notifications/whatsapp-status").json() == {"online": False}


def test_whatsapp_send_error_is_generic(db, scenario):
    advisor, student, _, _ = scenario
    student.phone = "11999999999"
    db.commit()
    as_user(advisor)
    leak = {"success": False, "error": "HTTP 500: http://pgo_evolution:8080 apikey=segredo"}
    with patch("app.routers.notification.dispatch_whatsapp_custom_message", return_value=leak):
        resp = client.post("/notifications/send", json={
            "target_type": "individual", "student_id": student.id, "channel": "whatsapp", "message": "oi",
        })
    assert resp.status_code == 200
    assert "pgo_evolution" not in resp.text and "segredo" not in resp.text


# 13 e 16. Swagger e segredos por ambiente ------------------------------

def test_production_requires_strong_secret_and_disables_docs():
    with pytest.raises(ValidationError):
        Settings(ENVIRONMENT="production", SECRET_KEY="curta")
    with pytest.raises(ValidationError):
        Settings(ENVIRONMENT="production", SECRET_KEY="change-this-in-production-use-a-strong-secret-key")
    prod = Settings(ENVIRONMENT="production", SECRET_KEY="a" * 64)
    assert prod.api_docs_enabled is False
    assert Settings(ENVIRONMENT="development", SECRET_KEY="x").api_docs_enabled is True


def test_evolution_is_not_called_without_api_key():
    from app.services import whatsapp_client
    with patch.object(whatsapp_client.settings, "WHATSAPP_API_URL", "http://evolution:8080"), \
         patch.object(whatsapp_client.settings, "WHATSAPP_API_KEY", ""), \
         patch("app.services.whatsapp_client.httpx.Client") as http:
        result = whatsapp_client.send_evolution_api_direct("11999999999", "oi")
    assert result == {"success": False, "reason": "no_api_key"}
    http.assert_not_called()


# 14 e 15. Cabeçalhos e CORS --------------------------------------------

def test_api_sends_security_headers():
    resp = client.get("/")
    assert resp.headers["x-content-type-options"] == "nosniff"
    assert resp.headers["x-frame-options"] == "DENY"
    assert resp.headers["cache-control"] == "no-store"


def test_cors_does_not_allow_legacy_origin():
    def preflight(origin):
        return client.options("/users/me", headers={"Origin": origin, "Access-Control-Request-Method": "GET"})

    assert "access-control-allow-origin" not in preflight("https://prototype-pgo.vercel.app").headers
    allowed = preflight("http://localhost:5173")
    assert allowed.headers["access-control-allow-origin"] == "http://localhost:5173"
    assert "access-control-allow-credentials" not in allowed.headers


# Baixos: limites de tamanho e mensagem de validação legível ----------

def test_text_limits_return_readable_message(scenario):
    advisor, _, guidance, _ = scenario
    as_user(advisor)
    resp = client.post("/tasks/", json={"title": "x" * 201, "guidance_id": guidance.id})
    assert resp.status_code == 422
    assert resp.json()["detail"] == "O campo título deve ter no máximo 200 caracteres."
    resp = client.put("/users/me", json={"phone": "<script>"})
    assert resp.status_code == 422 and isinstance(resp.json()["detail"], str)
    weak = client.post("/auth/signup", json={"name": "A", "email": "a@t.com", "type": "student", "password": "curta"})
    assert "no mínimo 8 caracteres" in weak.json()["detail"]
