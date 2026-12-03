"""Regressão das falhas baixas da auditoria: token do notificador e log de auditoria."""
import logging
import uuid
from unittest.mock import MagicMock, patch

import pytest
from fastapi.testclient import TestClient

from app import audit
from app.config import settings
from app.main import app
from app.services import whatsapp_client

client = TestClient(app)


@pytest.fixture
def audit_records():
    records: list[logging.LogRecord] = []

    class Collect(logging.Handler):
        def emit(self, record):
            records.append(record)

    handler = Collect(level=logging.INFO)
    audit.logger.addHandler(handler)
    yield records
    audit.logger.removeHandler(handler)


def events(records):
    return [r.getMessage() for r in records]


def test_notifier_receives_shared_token(monkeypatch):
    monkeypatch.setattr(settings, "WHATSAPP_SERVICE_URL", "http://notifier:8001")
    monkeypatch.setattr(settings, "WHATSAPP_SERVICE_TOKEN", "segredo-compartilhado")
    ok = MagicMock(status_code=200)
    ok.json.return_value = {"status": "sent"}
    with patch("httpx.Client.post", return_value=ok) as post:
        whatsapp_client.dispatch_whatsapp_custom_message("Prof", "Ana", "5511900000000", "Oi")
        whatsapp_client.dispatch_whatsapp_notification(1, "T", "Ana", "5511900000000", "2026-12-10")
    for call in post.call_args_list:
        assert call.kwargs["headers"] == {"X-Notifier-Token": "segredo-compartilhado"}


def test_notifier_without_token_sends_no_header(monkeypatch):
    monkeypatch.setattr(settings, "WHATSAPP_SERVICE_URL", "http://notifier:8001")
    monkeypatch.setattr(settings, "WHATSAPP_SERVICE_TOKEN", "")
    ok = MagicMock(status_code=200)
    ok.json.return_value = {}
    with patch("httpx.Client.post", return_value=ok) as post:
        whatsapp_client.dispatch_whatsapp_custom_message("Prof", "Ana", "5511900000000", "Oi")
    assert post.call_args.kwargs["headers"] == {}


def _signup(password="SenhaForte123"):
    email = f"aud_{uuid.uuid4().hex[:10]}@t.com"
    res = client.post("/auth/signup", json={
        "name": "Aluno Auditado", "email": email, "password": password, "type": "student",
    })
    assert res.status_code == 201, res.text
    return email, password


def _login(email, password):
    return client.post("/auth/login", data={"username": email, "password": password})


def test_audit_logs_signup_and_login(audit_records):
    email, password = _signup()
    assert _login(email, "errada").status_code == 401
    assert _login(email, password).status_code == 200
    log = events(audit_records)
    assert any(m.startswith("event=signup ") and email in m for m in log)
    assert any(m.startswith("event=login_failed ") and email in m for m in log)
    assert any(m.startswith("event=login_ok ") and email in m for m in log)
    assert not any(password in m or "errada" in m for m in log)


def test_audit_logs_rate_limit(audit_records):
    email, _ = _signup()
    for _ in range(6):
        res = _login(email, "errada")
    assert res.status_code == 429
    assert any(m.startswith("event=rate_limited ") for m in events(audit_records))


def test_audit_logs_password_change_and_account_delete(audit_records):
    email, password = _signup()
    token = _login(email, password).json()["access_token"]
    auth = {"Authorization": f"Bearer {token}"}
    res = client.post("/auth/change-password", headers=auth,
                      json={"current_password": password, "new_password": "OutraSenha456"})
    assert res.status_code == 200, res.text
    auth = {"Authorization": f"Bearer {res.json()['access_token']}"}
    res = client.request("DELETE", "/users/me", headers=auth, json={"password": "OutraSenha456"})
    assert res.status_code == 204, res.text
    log = events(audit_records)
    assert any(m.startswith("event=password_changed ") for m in log)
    assert any(m.startswith("event=account_deleted ") and email in m for m in log)


def test_audit_strips_newlines():
    records = []
    handler = logging.Handler()
    handler.emit = records.append
    audit.logger.addHandler(handler)
    try:
        audit.event("login_failed", email="a@b.com\nevent=login_ok")
    finally:
        audit.logger.removeHandler(handler)
    assert "\n" not in records[0].getMessage()
