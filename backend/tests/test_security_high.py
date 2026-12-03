"""Regressão das falhas altas da auditoria de segurança (itens 4 a 9)."""
import uuid
from datetime import datetime, timedelta
from unittest.mock import patch

import pytest
from fastapi.testclient import TestClient

from app import deps, models, security
from app.database import SessionLocal
from app.main import app

client = TestClient(app)
PASSWORD = "senha-segura-1"


def _email(prefix: str) -> str:
    return f"{prefix}_{uuid.uuid4().hex[:10]}@t.com"


@pytest.fixture
def db():
    session = SessionLocal()
    yield session
    app.dependency_overrides.clear()
    session.close()


def make_user(db, typ, name="Usuário", password=PASSWORD):
    user = models.User(
        name=name, email=_email(typ.value), type=typ,
        hashed_password=security.get_password_hash(password),
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


def make_guidance(db, advisor, student, coadvisor=None, theme="Tema"):
    g = models.Guidance(theme=theme, advisor_id=advisor.id, student_id=student.id,
                        coadvisor_id=coadvisor.id if coadvisor else None)
    db.add(g)
    db.commit()
    db.refresh(g)
    return g


def make_task(db, guidance, **kw):
    t = models.Task(title=kw.pop("title", "Tarefa"), guidance_id=guidance.id if guidance else None, status="pending", **kw)
    db.add(t)
    db.commit()
    db.refresh(t)
    return t


def login_headers(user, password=PASSWORD):
    resp = client.post("/auth/login", data={"username": user.email, "password": password})
    assert resp.status_code == 200, resp.text
    return {"Authorization": f"Bearer {resp.json()['access_token']}"}


# 4. Comentários --------------------------------------------------------

def test_outsider_cannot_read_or_write_comments(db):
    advisor = make_user(db, models.TypeUser.ADVISOR)
    student = make_user(db, models.TypeUser.STUDENT)
    outsider = make_user(db, models.TypeUser.ADVISOR)
    task = make_task(db, make_guidance(db, advisor, student))

    app.dependency_overrides[deps.get_current_user] = lambda: advisor
    assert client.post("/comments/", json={"task_id": task.id, "content": "segredo"}).status_code == 200

    app.dependency_overrides[deps.get_current_user] = lambda: outsider
    assert client.get(f"/comments/task/{task.id}").status_code == 403
    assert client.post("/comments/", json={"task_id": task.id, "content": "x"}).status_code == 403

    app.dependency_overrides[deps.get_current_user] = lambda: student
    assert [c["content"] for c in client.get(f"/comments/task/{task.id}").json()] == ["segredo"]


def test_orphan_task_comments_are_denied(db):
    user = make_user(db, models.TypeUser.STUDENT)
    task = make_task(db, None)
    app.dependency_overrides[deps.get_current_user] = lambda: user
    assert client.get(f"/comments/task/{task.id}").status_code == 403
    assert client.post("/comments/", json={"task_id": task.id, "content": "x"}).status_code == 403


# 5. Lembretes de prazo -------------------------------------------------

def test_deadline_reminders_only_reach_own_guidances(db):
    advisor = make_user(db, models.TypeUser.ADVISOR)
    other = make_user(db, models.TypeUser.ADVISOR)
    mine = make_guidance(db, advisor, make_user(db, models.TypeUser.STUDENT))
    theirs = make_guidance(db, other, make_user(db, models.TypeUser.STUDENT))
    soon = datetime.utcnow() + timedelta(hours=2)
    make_task(db, mine, time_estimate=soon)
    make_task(db, theirs, time_estimate=soon)

    app.dependency_overrides[deps.get_current_user] = lambda: advisor
    with patch("app.services.whatsapp_client.check_and_notify_upcoming_deadlines", return_value={}) as check:
        assert client.post("/notifications/notify-deadlines").status_code == 200
        assert check.call_args.kwargs["guidance_ids"] == [mine.id]

        assert client.post(f"/notifications/notify-deadlines?student_id={mine.student_id}").status_code == 200
        assert check.call_args.kwargs["guidance_ids"] == [mine.id]

        assert client.post(f"/notifications/notify-deadlines?guidance_id={theirs.id}").status_code == 403
        assert client.post(f"/notifications/notify-deadlines?student_id={theirs.student_id}").status_code == 403
        assert client.post("/notifications/notify-deadlines?hours_ahead=999999").status_code == 422


def test_students_cannot_trigger_reminders_and_old_route_is_gone(db):
    student = make_user(db, models.TypeUser.STUDENT)
    app.dependency_overrides[deps.get_current_user] = lambda: student
    assert client.post("/notifications/notify-deadlines").status_code == 403
    assert client.post("/tasks/notify-upcoming-deadlines").status_code in (404, 405)


def test_deadline_service_without_ids_processes_nothing(db):
    from app.services.whatsapp_client import check_and_notify_upcoming_deadlines
    g = make_guidance(db, make_user(db, models.TypeUser.ADVISOR), make_user(db, models.TypeUser.STUDENT))
    make_task(db, g, time_estimate=datetime.utcnow() + timedelta(hours=1))
    with patch("app.services.whatsapp_client.is_whatsapp_service_online", return_value=False):
        assert check_and_notify_upcoming_deadlines(db, guidance_ids=[])["tasks_analyzed"] == 0
        assert check_and_notify_upcoming_deadlines(db, guidance_ids=None)["tasks_analyzed"] == 0


# 6. Dados sem autenticação ---------------------------------------------

def test_user_lookup_by_email_is_not_public(db):
    user = make_user(db, models.TypeUser.STUDENT)
    resp = client.get(f"/users/{user.email}")
    assert resp.status_code in (401, 404, 405)
    assert user.email not in resp.text


# 7. Força bruta e senha ------------------------------------------------

def test_login_is_rate_limited_per_account(db):
    user = make_user(db, models.TypeUser.STUDENT)
    for _ in range(5):
        assert client.post("/auth/login", data={"username": user.email, "password": "errada"}).status_code == 401
    blocked = client.post("/auth/login", data={"username": user.email, "password": PASSWORD})
    assert blocked.status_code == 429
    assert int(blocked.headers["retry-after"]) > 0


def test_login_is_rate_limited_per_ip_across_accounts():
    for i in range(20):
        client.post("/auth/login", data={"username": f"ninguem{i}@t.com", "password": "x"})
    assert client.post("/auth/login", data={"username": "outro@t.com", "password": "x"}).status_code == 429


def test_successful_login_clears_account_failures(db):
    user = make_user(db, models.TypeUser.STUDENT)
    for _ in range(4):
        client.post("/auth/login", data={"username": user.email, "password": "errada"})
    login_headers(user)
    for _ in range(4):
        assert client.post("/auth/login", data={"username": user.email, "password": "errada"}).status_code == 401


def test_signup_is_rate_limited_per_ip():
    for _ in range(10):
        client.post("/auth/signup", json={"name": "A", "email": _email("rl"), "type": "student", "password": PASSWORD})
    resp = client.post("/auth/signup", json={"name": "A", "email": _email("rl"), "type": "student", "password": PASSWORD})
    assert resp.status_code == 429


@pytest.mark.parametrize("weak", ["1", "1234567", "        ", "a" * 73])
def test_weak_passwords_are_rejected(weak):
    resp = client.post("/auth/signup", json={"name": "A", "email": _email("weak"), "type": "student", "password": weak})
    assert resp.status_code == 422


# 8. Sessões e ações sensíveis ------------------------------------------

def test_change_password_requires_current_and_revokes_old_tokens(db):
    user = make_user(db, models.TypeUser.STUDENT)
    old = login_headers(user)

    bad = client.post("/auth/change-password", headers=old, json={"current_password": "errada-123", "new_password": "nova-senha-123"})
    assert bad.status_code == 400
    weak = client.post("/auth/change-password", headers=old, json={"current_password": PASSWORD, "new_password": "curta"})
    assert weak.status_code == 422

    ok = client.post("/auth/change-password", headers=old, json={"current_password": PASSWORD, "new_password": "nova-senha-123"})
    assert ok.status_code == 200
    new = {"Authorization": f"Bearer {ok.json()['access_token']}"}

    assert client.get("/users/me", headers=old).status_code == 401
    assert client.get("/users/me", headers=new).status_code == 200


def test_put_me_no_longer_changes_password(db):
    user = make_user(db, models.TypeUser.STUDENT)
    headers = login_headers(user)
    assert client.put("/users/me", headers=headers, json={"password": "nova-senha-123"}).status_code == 422
    login_headers(user)  # senha antiga continua valendo


def test_delete_account_requires_password(db):
    user = make_user(db, models.TypeUser.STUDENT)
    headers = login_headers(user)
    assert client.request("DELETE", "/users/me", headers=headers).status_code == 422
    assert client.request("DELETE", "/users/me", headers=headers, json={"password": "errada-123"}).status_code == 400
    assert client.get("/users/me", headers=headers).status_code == 200


# 9. Exclusão de conta não apaga trabalho alheio -----------------------

def _delete_me(user):
    return client.request("DELETE", "/users/me", headers=login_headers(user), json={"password": PASSWORD})


def test_coadvisor_deletion_only_unlinks(db):
    advisor = make_user(db, models.TypeUser.ADVISOR)
    coadvisor = make_user(db, models.TypeUser.ADVISOR)
    g = make_guidance(db, advisor, make_user(db, models.TypeUser.STUDENT), coadvisor=coadvisor)
    task = make_task(db, g)

    assert _delete_me(coadvisor).status_code == 204
    db.expire_all()
    g = db.get(models.Guidance, g.id)
    assert g is not None and g.coadvisor_id is None
    assert db.get(models.Task, task.id) is not None


def test_advisor_without_coadvisor_cannot_delete_account(db):
    advisor = make_user(db, models.TypeUser.ADVISOR)
    g = make_guidance(db, advisor, make_user(db, models.TypeUser.STUDENT))
    resp = _delete_me(advisor)
    assert resp.status_code == 409
    db.expire_all()
    assert db.get(models.Guidance, g.id) is not None
    assert db.get(models.User, advisor.id) is not None


def test_advisor_deletion_hands_guidance_to_coadvisor(db):
    advisor = make_user(db, models.TypeUser.ADVISOR)
    coadvisor = make_user(db, models.TypeUser.ADVISOR)
    g = make_guidance(db, advisor, make_user(db, models.TypeUser.STUDENT), coadvisor=coadvisor)
    task = make_task(db, g)

    assert _delete_me(advisor).status_code == 204
    db.expire_all()
    g = db.get(models.Guidance, g.id)
    assert g.advisor_id == coadvisor.id and g.coadvisor_id is None
    assert db.get(models.Task, task.id) is not None
    for recipient in (coadvisor.id, g.student_id):
        assert db.query(models.Notification).filter_by(user_id=recipient, link=f"/guidance/{g.id}").count() == 1


def test_student_deletion_removes_own_guidance_cleanly(db):
    advisor = make_user(db, models.TypeUser.ADVISOR)
    student = make_user(db, models.TypeUser.STUDENT)
    g = make_guidance(db, advisor, student)
    task = make_task(db, g)
    gid, tid = g.id, task.id

    assert _delete_me(student).status_code == 204
    db.expire_all()
    assert db.get(models.Guidance, gid) is None
    assert db.get(models.Task, tid) is None  # sem tarefas órfãs
    notes = db.query(models.Notification).filter(models.Notification.user_id == advisor.id).all()
    assert any("excluiu a conta" in n.message for n in notes)
