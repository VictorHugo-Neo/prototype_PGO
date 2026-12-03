import os
from fastapi import FastAPI, Depends, HTTPException
from fastapi.encoders import jsonable_encoder
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from starlette.exceptions import HTTPException as StarletteHTTPException
from sqlalchemy.orm import Session
from sqlalchemy import text
from .database import engine, Base, get_db
from .config import settings

from .routers import users, auth, guidance, task, comment, attachment, notification, meeting, report, stats, kanban

def init_db():
    Base.metadata.create_all(bind=engine)
    if engine.dialect.name == "postgresql":
        try:
            with engine.begin() as conn:
                conn.execute(text("""
                    DO $$
                    BEGIN
                        IF EXISTS (
                            SELECT 1
                            FROM information_schema.columns
                            WHERE table_name = 'tasks'
                              AND column_name = 'status'
                              AND udt_name = 'statustask'
                        ) THEN
                            ALTER TABLE tasks ALTER COLUMN status DROP DEFAULT;
                            ALTER TABLE tasks ALTER COLUMN status TYPE VARCHAR USING status::text;
                            ALTER TABLE tasks ALTER COLUMN status SET DEFAULT 'pending';
                        END IF;

                        IF NOT EXISTS (
                            SELECT 1
                            FROM information_schema.columns
                            WHERE table_name = 'kanban_columns'
                              AND column_name = 'created_at'
                        ) THEN
                            ALTER TABLE kanban_columns ADD COLUMN created_at TIMESTAMP WITH TIME ZONE DEFAULT now();
                        END IF;

                        IF NOT EXISTS (
                            SELECT 1
                            FROM information_schema.columns
                            WHERE table_name = 'tasks'
                              AND column_name = 'creator_id'
                        ) THEN
                            ALTER TABLE tasks ADD COLUMN creator_id INTEGER REFERENCES users(id);
                        END IF;

                        IF NOT EXISTS (
                            SELECT 1
                            FROM information_schema.columns
                            WHERE table_name = 'guidances'
                              AND column_name = 'coadvisor_id'
                        ) THEN
                            ALTER TABLE guidances ADD COLUMN coadvisor_id INTEGER REFERENCES users(id);
                        END IF;

                        IF NOT EXISTS (
                            SELECT 1
                            FROM information_schema.columns
                            WHERE table_name = 'meetings'
                              AND column_name = 'creator_id'
                        ) THEN
                            ALTER TABLE meetings ADD COLUMN creator_id INTEGER REFERENCES users(id);
                        END IF;

                        IF NOT EXISTS (
                            SELECT 1
                            FROM information_schema.columns
                            WHERE table_name = 'users'
                              AND column_name = 'phone'
                        ) THEN
                            ALTER TABLE users ADD COLUMN phone VARCHAR;
                        END IF;

                        IF NOT EXISTS (
                            SELECT 1
                            FROM information_schema.columns
                            WHERE table_name = 'users'
                              AND column_name = 'completed_tours'
                        ) THEN
                            ALTER TABLE users ADD COLUMN completed_tours JSON DEFAULT '[]'::json;
                        END IF;

                        IF NOT EXISTS (
                            SELECT 1
                            FROM information_schema.columns
                            WHERE table_name = 'users'
                              AND column_name = 'token_version'
                        ) THEN
                            ALTER TABLE users ADD COLUMN token_version INTEGER NOT NULL DEFAULT 0;
                        END IF;

                        IF NOT EXISTS (
                            SELECT 1
                            FROM information_schema.columns
                            WHERE table_name = 'notifications'
                              AND column_name = 'sender_id'
                        ) THEN
                            ALTER TABLE notifications ADD COLUMN sender_id INTEGER REFERENCES users(id);
                        END IF;

                        IF NOT EXISTS (
                            SELECT 1
                            FROM information_schema.columns
                            WHERE table_name = 'notifications'
                              AND column_name = 'title'
                        ) THEN
                            ALTER TABLE notifications ADD COLUMN title VARCHAR;
                        END IF;

                        IF NOT EXISTS (
                            SELECT 1
                            FROM information_schema.columns
                            WHERE table_name = 'notifications'
                              AND column_name = 'channel'
                        ) THEN
                            ALTER TABLE notifications ADD COLUMN channel VARCHAR DEFAULT 'platform';
                        END IF;
                    END $$;
                """))
        except Exception:
            pass
    elif engine.dialect.name == "sqlite":
        try:
            with engine.begin() as conn:
                task_cols = [c[1] for c in conn.execute(text("PRAGMA table_info(tasks)")).fetchall()]
                if task_cols and "creator_id" not in task_cols:
                    conn.execute(text("ALTER TABLE tasks ADD COLUMN creator_id INTEGER REFERENCES users(id)"))

                guidance_cols = [c[1] for c in conn.execute(text("PRAGMA table_info(guidances)")).fetchall()]
                if guidance_cols and "coadvisor_id" not in guidance_cols:
                    conn.execute(text("ALTER TABLE guidances ADD COLUMN coadvisor_id INTEGER REFERENCES users(id)"))

                meeting_cols = [c[1] for c in conn.execute(text("PRAGMA table_info(meetings)")).fetchall()]
                if meeting_cols and "creator_id" not in meeting_cols:
                    conn.execute(text("ALTER TABLE meetings ADD COLUMN creator_id INTEGER REFERENCES users(id)"))

                user_cols = [c[1] for c in conn.execute(text("PRAGMA table_info(users)")).fetchall()]
                if user_cols and "phone" not in user_cols:
                    conn.execute(text("ALTER TABLE users ADD COLUMN phone VARCHAR"))
                if user_cols and "completed_tours" not in user_cols:
                    conn.execute(text("ALTER TABLE users ADD COLUMN completed_tours JSON DEFAULT '[]'"))
                if user_cols and "token_version" not in user_cols:
                    conn.execute(text("ALTER TABLE users ADD COLUMN token_version INTEGER NOT NULL DEFAULT 0"))

                notif_cols = [c[1] for c in conn.execute(text("PRAGMA table_info(notifications)")).fetchall()]
                if notif_cols:
                    if "sender_id" not in notif_cols:
                        conn.execute(text("ALTER TABLE notifications ADD COLUMN sender_id INTEGER REFERENCES users(id)"))
                    if "title" not in notif_cols:
                        conn.execute(text("ALTER TABLE notifications ADD COLUMN title VARCHAR"))
                    if "channel" not in notif_cols:
                        conn.execute(text("ALTER TABLE notifications ADD COLUMN channel VARCHAR DEFAULT 'platform'"))
        except Exception:
            pass

init_db()

_docs = settings.api_docs_enabled
app = FastAPI(
    title="PGO API",
    version="1.0.0",
    docs_url="/docs" if _docs else None,
    redoc_url="/redoc" if _docs else None,
    openapi_url="/openapi.json" if _docs else None,
)

# A autenticação é por token no cabeçalho Authorization, sem cookies: não há
# motivo para allow_credentials. Content-Disposition é lido no download do relatório.
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=False,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE"],
    allow_headers=["Authorization", "Content-Type"],
    expose_headers=["Content-Disposition"],
)


FIELD_LABELS = {
    "name": "nome", "phone": "telefone", "theme": "tema", "title": "título",
    "description": "descrição", "content": "comentário", "topic": "pauta",
    "message": "mensagem", "password": "senha", "new_password": "nova senha",
}


def _validation_message(error: dict) -> str:
    field = next((str(p) for p in reversed(error.get("loc", ())) if isinstance(p, str)), "")
    label = FIELD_LABELS.get(field, field or "campo")
    ctx = error.get("ctx") or {}
    kind = error.get("type", "")
    if kind == "string_too_long":
        return f"O campo {label} deve ter no máximo {ctx.get('max_length')} caracteres."
    if kind == "string_too_short":
        return f"O campo {label} não pode ficar vazio."
    if kind == "string_pattern_mismatch":
        return f"O campo {label} tem caracteres inválidos."
    if kind == "value_error":
        # Mensagens dos nossos validadores (ex.: política de senha) já estão em português.
        return str(ctx.get("error") or error.get("msg", "Dados inválidos."))
    return f"Valor inválido no campo {label}."


@app.exception_handler(RequestValidationError)
async def validation_error_handler(request, exc: RequestValidationError):
    # As telas mostram `detail` como texto: uma lista de objetos ali quebraria a mensagem.
    errors = jsonable_encoder(exc.errors())
    return JSONResponse(
        status_code=422,
        content={"detail": _validation_message(errors[0]) if errors else "Dados inválidos.", "errors": errors},
    )


@app.middleware("http")
async def security_headers(request, call_next):
    # Também ficam no Caddy; aqui valem mesmo se a API for exposta por outro caminho.
    response = await call_next(request)
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    response.headers.setdefault("X-Frame-Options", "DENY")
    response.headers.setdefault("Referrer-Policy", "no-referrer")
    if not request.url.path.startswith("/static/"):
        # Respostas da API têm dados pessoais: nada de cache em proxy ou disco.
        response.headers.setdefault("Cache-Control", "no-store")
    return response

app.include_router(users.router)
app.include_router(auth.router)
app.include_router(guidance.router)
app.include_router(task.router) 
app.include_router(kanban.router) 
app.include_router(comment.router)
app.include_router(attachment.router)
app.include_router(notification.router)
app.include_router(meeting.router)
app.include_router(report.router)
PUBLIC_STATIC_EXTENSIONS = (".jpg", ".jpeg", ".png", ".webp", ".gif")


class PublicStaticFiles(StaticFiles):
    """Serve só imagens públicas (avatares).

    A API fica no mesmo domínio do site: um .html ou .svg servido daqui rodaria
    scripts com acesso ao token do usuário. Por isso só saem extensões de imagem
    raster, com nosniff e uma CSP que bloqueia qualquer script.
    """

    def __init__(self, *args, private_dirs: tuple[str, ...] = ("uploads",), **kwargs):
        super().__init__(*args, **kwargs)
        self._private_dirs = [
            os.path.realpath(os.path.join(str(self.directory), d)) for d in private_dirs
        ]

    async def get_response(self, path: str, scope):
        resolved = os.path.realpath(os.path.join(str(self.directory), path))
        for private in self._private_dirs:
            if resolved == private or resolved.startswith(private + os.sep):
                raise StarletteHTTPException(status_code=404)
        if not resolved.lower().endswith(PUBLIC_STATIC_EXTENSIONS):
            raise StarletteHTTPException(status_code=404)
        response = await super().get_response(path, scope)
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["Content-Security-Policy"] = "default-src 'none'; sandbox"
        return response


app.mount("/static", PublicStaticFiles(directory="static"), name="static")
app.include_router(stats.router)

@app.get("/")
def read_root():
    return {"message": "API do Projeto de Gestão de Orientação está rodando!"}

@app.get("/health")
def health_check(db: Session = Depends(get_db)):
    try:
        db.execute(text("SELECT 1"))
        return {"status": "ok", "database": "connected"}
    except Exception:
        raise HTTPException(status_code=503, detail="Database unreachable")