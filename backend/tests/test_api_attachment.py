import io
import os
import random

import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.database import SessionLocal, get_db
from app import models, deps

client = TestClient(app)


def _real_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@pytest.fixture(autouse=True)
def _isolate_overrides():
    # Outros módulos de teste trocam o get_db globalmente; aqui usamos o mesmo banco do SessionLocal.
    previous = dict(app.dependency_overrides)
    app.dependency_overrides[get_db] = _real_db
    yield
    app.dependency_overrides.clear()
    app.dependency_overrides.update(previous)


def _setup_guidance_with_task():
    db = SessionLocal()
    suffix = random.randint(100000, 999999)
    advisor = models.User(name="Orientador", email=f"att_adv{suffix}@test.com",
                          type=models.TypeUser.ADVISOR, hashed_password="hash")
    student = models.User(name="Aluno", email=f"att_stu{suffix}@test.com",
                          type=models.TypeUser.STUDENT, hashed_password="hash")
    outsider = models.User(name="Intruso", email=f"att_out{suffix}@test.com",
                           type=models.TypeUser.STUDENT, hashed_password="hash")
    db.add_all([advisor, student, outsider])
    db.commit()
    for u in (advisor, student, outsider):
        db.refresh(u)

    guidance = models.Guidance(theme="Tema", advisor_id=advisor.id, student_id=student.id)
    db.add(guidance)
    db.commit()
    db.refresh(guidance)

    task = models.Task(title="Tarefa", guidance_id=guidance.id)
    db.add(task)
    db.commit()
    db.refresh(task)
    for obj in (advisor, student, outsider):
        db.refresh(obj)
    # Desanexa os objetos já carregados para usá-los depois que a sessão fechar
    db.expunge_all()
    db.close()
    return advisor, student, outsider, task


def _upload(task_id):
    return client.post(
        f"/attachments/task/{task_id}",
        files={"file": ("documento.txt", io.BytesIO(b"conteudo"), "text/plain")},
    )


def test_student_can_delete_attachment_and_file_is_removed():
    _, student, _, task = _setup_guidance_with_task()
    app.dependency_overrides[deps.get_current_user] = lambda: student

    created = _upload(task.id)
    assert created.status_code == 200
    att = created.json()
    assert os.path.exists(att["file_path"])

    resp = client.delete(f"/attachments/{att['id']}")
    assert resp.status_code == 204
    assert not os.path.exists(att["file_path"])

    remaining = client.get(f"/attachments/task/{task.id}").json()
    assert all(a["id"] != att["id"] for a in remaining)


def test_advisor_can_delete_attachment():
    advisor, student, _, task = _setup_guidance_with_task()
    app.dependency_overrides[deps.get_current_user] = lambda: student
    att = _upload(task.id).json()

    app.dependency_overrides[deps.get_current_user] = lambda: advisor
    assert client.delete(f"/attachments/{att['id']}").status_code == 204


def test_outsider_cannot_delete_attachment():
    _, student, outsider, task = _setup_guidance_with_task()
    app.dependency_overrides[deps.get_current_user] = lambda: student
    att = _upload(task.id).json()

    app.dependency_overrides[deps.get_current_user] = lambda: outsider
    try:
        resp = client.delete(f"/attachments/{att['id']}")
        assert resp.status_code == 403
        assert os.path.exists(att["file_path"])
    finally:
        if os.path.exists(att["file_path"]):
            os.remove(att["file_path"])


def test_delete_missing_attachment_returns_404():
    _, student, _, _ = _setup_guidance_with_task()
    app.dependency_overrides[deps.get_current_user] = lambda: student
    assert client.delete("/attachments/999999999").status_code == 404
