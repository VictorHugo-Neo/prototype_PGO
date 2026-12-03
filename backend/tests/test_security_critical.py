"""Regressão das falhas críticas da auditoria de segurança.

1. Avatar: só imagem de verdade, regravada; nada de .html/.svg servido no domínio do site.
2. Cadastro de orientador exige código de convite; lista de alunos exige busca.
3. Relatório PDF: texto do usuário não vira marcação do ReportLab.
"""
import io
import os
import random

import pytest
from fastapi.testclient import TestClient
from PIL import Image

from app import deps, models
from app.config import settings
from app.database import SessionLocal
from app.main import app

client = TestClient(app)


def _png_bytes(fmt: str = "PNG") -> bytes:
    buf = io.BytesIO()
    Image.new("RGB", (16, 16), "red").save(buf, format=fmt)
    return buf.getvalue()


def _student_headers():
    email = f"sec_student_{random.randint(100000, 999999)}@example.com"
    client.post("/users/", json={"name": "Aluno Sec", "email": email, "type": "student", "password": "senha-segura-1"})
    token = client.post("/auth/login", data={"username": email, "password": "senha-segura-1"}).json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture
def db():
    session = SessionLocal()
    created = []
    yield session, created
    app.dependency_overrides.clear()
    for obj in reversed(created):
        session.delete(session.merge(obj))
    session.commit()
    session.close()


# 1. Avatar ---------------------------------------------------------------

@pytest.mark.parametrize(
    "filename,content,content_type",
    [
        ("x.html", b"<html><script>alert(1)</script></html>", "image/png"),
        ("x.svg", b'<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>', "image/svg+xml"),
        ("x.png", b"nao e imagem", "image/png"),
    ],
)
def test_avatar_rejects_non_images(filename, content, content_type):
    headers = _student_headers()
    resp = client.post("/users/me/avatar", headers=headers, files={"file": (filename, io.BytesIO(content), content_type)})
    assert resp.status_code == 400


def test_avatar_is_reencoded_with_safe_extension():
    headers = _student_headers()
    # Extensão e content-type mentem; o conteúdo é PNG válido com HTML colado no fim.
    payload = _png_bytes() + b"<script>alert(1)</script>"
    resp = client.post("/users/me/avatar", headers=headers, files={"file": ("x.html", io.BytesIO(payload), "text/html")})
    assert resp.status_code == 200
    path = resp.json()["avatar_path"]
    assert path.endswith(".png")
    with open(path, "rb") as f:
        assert b"<script>" not in f.read()

    served = client.get(f"/{path}")
    assert served.status_code == 200
    assert served.headers["content-type"] == "image/png"
    assert served.headers["x-content-type-options"] == "nosniff"
    assert "sandbox" in served.headers["content-security-policy"]
    client.delete("/users/me/avatar", headers=headers)


def test_avatar_too_large_is_rejected():
    headers = _student_headers()
    big = io.BytesIO(b"0" * (5 * 1024 * 1024 + 1))
    resp = client.post("/users/me/avatar", headers=headers, files={"file": ("big.png", big, "image/png")})
    assert resp.status_code == 413


def test_static_does_not_serve_non_image_files():
    rogue = os.path.join("static", "avatars", f"rogue_{random.randint(1000, 9999)}.html")
    with open(rogue, "w") as f:
        f.write("<script>alert(1)</script>")
    try:
        assert client.get(f"/{rogue}").status_code == 404
    finally:
        os.remove(rogue)


# 2. Cadastro de orientador e lista de alunos ---------------------------

@pytest.mark.parametrize("route", ["/auth/signup", "/users/"])
def test_advisor_signup_requires_invite_code(monkeypatch, route):
    monkeypatch.setattr(settings, "ADVISOR_SIGNUP_CODE", "convite-certo")
    base = {"name": "Prof", "type": "advisor", "password": "senha-segura-1"}

    def email():
        return f"sec_prof_{random.randint(100000, 999999)}@example.com"

    assert client.post(route, json={**base, "email": email()}).status_code == 403
    assert client.post(route, json={**base, "email": email(), "signup_code": "errado"}).status_code == 403
    ok = client.post(route, json={**base, "email": email(), "signup_code": "convite-certo"})
    assert ok.status_code in (200, 201)
    assert ok.json()["type"] == "advisor"


def test_advisor_signup_closed_without_configured_code(monkeypatch):
    monkeypatch.setattr(settings, "ADVISOR_SIGNUP_CODE", "")
    resp = client.post("/auth/signup", json={
        "name": "Prof", "email": f"sec_prof_{random.randint(100000, 999999)}@example.com",
        "type": "advisor", "password": "senha-segura-1", "signup_code": "",
    })
    assert resp.status_code == 403


def test_student_signup_needs_no_code():
    resp = client.post("/auth/signup", json={
        "name": "Aluno", "email": f"sec_al_{random.randint(100000, 999999)}@example.com",
        "type": "student", "password": "senha-segura-1",
    })
    assert resp.status_code == 201


def test_available_students_requires_search_and_hides_foreign_theme(db):
    session, created = db
    suffix = random.randint(100000, 999999)
    me = models.User(name="Prof Eu", email=f"me_{suffix}@t.com", type=models.TypeUser.ADVISOR, hashed_password="h")
    other = models.User(name="Prof Outro", email=f"ot_{suffix}@t.com", type=models.TypeUser.ADVISOR, hashed_password="h")
    mine = models.User(name=f"Busca{suffix} Meu", email=f"a1_{suffix}@t.com", type=models.TypeUser.STUDENT, hashed_password="h")
    theirs = models.User(name=f"Busca{suffix} Dele", email=f"a2_{suffix}@t.com", type=models.TypeUser.STUDENT, hashed_password="h")
    session.add_all([me, other, mine, theirs])
    session.commit()
    g1 = models.Guidance(theme="Tema meu", advisor_id=me.id, student_id=mine.id)
    g2 = models.Guidance(theme="Tema secreto", advisor_id=other.id, student_id=theirs.id)
    session.add_all([g1, g2])
    session.commit()
    created += [me, other, mine, theirs, g1, g2]

    app.dependency_overrides[deps.get_current_user] = lambda: me

    assert client.get("/guidances/available-students").json() == []
    assert client.get("/guidances/available-students?q=ab").json() == []
    assert client.get("/guidances/available-students?q=%25%25%25").json() == []

    rows = {r["id"]: r for r in client.get(f"/guidances/available-students?q=Busca{suffix}").json()}
    assert rows[mine.id]["active_theme"] == "Tema meu"
    assert rows[theirs.id]["is_already_linked"] is True
    assert rows[theirs.id]["active_theme"] is None


# 3. Relatório PDF ------------------------------------------------------

@pytest.mark.parametrize("evil_name", ["<img src='/etc/hostname' width='50' height='50'/>", "<b>quebra", "A & B <font"])
def test_report_escapes_user_text(db, evil_name):
    session, created = db
    suffix = random.randint(100000, 999999)
    advisor = models.User(name="Prof PDF", email=f"pdfp_{suffix}@t.com", type=models.TypeUser.ADVISOR, hashed_password="h")
    student = models.User(name=evil_name, email=f"pdfa_{suffix}@t.com", type=models.TypeUser.STUDENT, hashed_password="h")
    session.add_all([advisor, student])
    session.commit()
    guidance = models.Guidance(theme=evil_name, advisor_id=advisor.id, student_id=student.id)
    session.add(guidance)
    session.commit()
    task = models.Task(title=evil_name, description=evil_name, guidance_id=guidance.id, status="pending")
    session.add(task)
    session.commit()
    created += [advisor, student, guidance, task]

    app.dependency_overrides[deps.get_current_user] = lambda: advisor
    resp = client.get(f"/report/{guidance.id}")
    assert resp.status_code == 200
    assert resp.content.startswith(b"%PDF")
