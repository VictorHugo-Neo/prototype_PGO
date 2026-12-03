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
    db.expunge_all()
    db.close()
    return advisor, student, outsider, task


def _disk_path(attachment_id):
    # A API não devolve mais o caminho interno; o teste lê do banco.
    session = SessionLocal()
    try:
        return session.get(models.Attachment, attachment_id).file_path
    finally:
        session.close()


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
    att_path = _disk_path(att["id"])
    assert os.path.exists(att_path)

    resp = client.delete(f"/attachments/{att['id']}")
    assert resp.status_code == 204
    assert not os.path.exists(att_path)

    remaining = client.get(f"/attachments/task/{task.id}").json()
    assert all(a["id"] != att["id"] for a in remaining)


def test_advisor_can_delete_attachment():
    advisor, student, _, task = _setup_guidance_with_task()
    app.dependency_overrides[deps.get_current_user] = lambda: student
    att = _upload(task.id).json()
    att_path = _disk_path(att["id"])

    app.dependency_overrides[deps.get_current_user] = lambda: advisor
    assert client.delete(f"/attachments/{att['id']}").status_code == 204


def test_outsider_cannot_delete_attachment():
    _, student, outsider, task = _setup_guidance_with_task()
    app.dependency_overrides[deps.get_current_user] = lambda: student
    att = _upload(task.id).json()
    att_path = _disk_path(att["id"])

    app.dependency_overrides[deps.get_current_user] = lambda: outsider
    try:
        resp = client.delete(f"/attachments/{att['id']}")
        assert resp.status_code == 403
        assert os.path.exists(att_path)
    finally:
        if os.path.exists(att_path):
            os.remove(att_path)


def test_delete_missing_attachment_returns_404():
    _, student, _, _ = _setup_guidance_with_task()
    app.dependency_overrides[deps.get_current_user] = lambda: student
    assert client.delete("/attachments/999999999").status_code == 404


def test_outsider_cannot_upload_attachment():
    _, _, outsider, task = _setup_guidance_with_task()
    app.dependency_overrides[deps.get_current_user] = lambda: outsider
    files_before = set(os.listdir("static/uploads"))

    resp = _upload(task.id)
    assert resp.status_code == 403
    assert set(os.listdir("static/uploads")) == files_before


def test_outsider_cannot_list_attachments():
    _, student, outsider, task = _setup_guidance_with_task()
    app.dependency_overrides[deps.get_current_user] = lambda: student
    att = _upload(task.id).json()
    att_path = _disk_path(att["id"])

    app.dependency_overrides[deps.get_current_user] = lambda: outsider
    try:
        assert client.get(f"/attachments/task/{task.id}").status_code == 403
    finally:
        app.dependency_overrides[deps.get_current_user] = lambda: student
        client.delete(f"/attachments/{att['id']}")


def test_members_can_upload_and_list_attachments():
    advisor, student, _, task = _setup_guidance_with_task()
    app.dependency_overrides[deps.get_current_user] = lambda: advisor
    att = _upload(task.id).json()
    att_path = _disk_path(att["id"])

    app.dependency_overrides[deps.get_current_user] = lambda: student
    listed = client.get(f"/attachments/task/{task.id}")
    assert listed.status_code == 200
    assert [a["id"] for a in listed.json()] == [att["id"]]
    client.delete(f"/attachments/{att['id']}")


def test_upload_and_list_for_missing_task_return_404():
    _, student, _, _ = _setup_guidance_with_task()
    app.dependency_overrides[deps.get_current_user] = lambda: student
    assert _upload(999999999).status_code == 404
    assert client.get("/attachments/task/999999999").status_code == 404


def test_members_can_download_attachment_with_original_name():
    advisor, student, _, task = _setup_guidance_with_task()
    app.dependency_overrides[deps.get_current_user] = lambda: student
    att = _upload(task.id).json()
    att_path = _disk_path(att["id"])

    app.dependency_overrides[deps.get_current_user] = lambda: advisor
    try:
        resp = client.get(f"/attachments/{att['id']}/download")
        assert resp.status_code == 200
        assert resp.content == b"conteudo"
        assert "documento.txt" in resp.headers["content-disposition"]
    finally:
        client.delete(f"/attachments/{att['id']}")


def test_outsider_cannot_download_attachment():
    _, student, outsider, task = _setup_guidance_with_task()
    app.dependency_overrides[deps.get_current_user] = lambda: student
    att = _upload(task.id).json()
    att_path = _disk_path(att["id"])

    app.dependency_overrides[deps.get_current_user] = lambda: outsider
    try:
        assert client.get(f"/attachments/{att['id']}/download").status_code == 403
    finally:
        app.dependency_overrides[deps.get_current_user] = lambda: student
        client.delete(f"/attachments/{att['id']}")


def test_download_requires_login():
    app.dependency_overrides.pop(deps.get_current_user, None)
    assert client.get("/attachments/1/download").status_code == 401


def test_uploads_are_not_served_publicly():
    _, student, _, task = _setup_guidance_with_task()
    app.dependency_overrides[deps.get_current_user] = lambda: student
    att = _upload(task.id).json()
    att_path = _disk_path(att["id"])
    try:
        public_url = "/" + att_path.replace("\\", "/")
        assert client.get(public_url).status_code == 404
        assert client.get(public_url.replace("/uploads/", "/./uploads/")).status_code == 404
    finally:
        client.delete(f"/attachments/{att['id']}")


def test_avatars_are_still_public():
    os.makedirs("static/avatars", exist_ok=True)
    path = "static/avatars/_teste_publico.png"
    with open(path, "wb") as f:
        f.write(b"ok")
    try:
        assert client.get("/static/avatars/_teste_publico.png").status_code == 200
    finally:
        os.remove(path)
