"""Log de auditoria dos eventos de segurança (login, senha, conta, limite).

Usa o logger "pgo.audit" com handler próprio em INFO, para os eventos aparecerem
no `docker logs` mesmo que o resto da aplicação esteja em WARNING. Uma linha por
evento, no formato `audit event=<nome> chave=valor ...`, fácil de filtrar com grep.
Nunca registra senha, token nem código de convite.
"""
import logging
import sys

from fastapi import Request

logger = logging.getLogger("pgo.audit")

if not logger.handlers:
    _handler = logging.StreamHandler(sys.stderr)
    _handler.setFormatter(logging.Formatter("%(asctime)s [AUDIT] %(message)s"))
    logger.addHandler(_handler)
    logger.setLevel(logging.INFO)
    logger.propagate = False


def _clean(value) -> str:
    # Valores vêm do cliente (e-mail digitado): sem quebra de linha, para não forjar linhas no log.
    text = str(value).replace("\r", " ").replace("\n", " ").replace('"', "'")
    text = text[:200]
    return f'"{text}"' if (" " in text or not text) else text


def event(name: str, request: Request | None = None, level: int = logging.INFO, **fields) -> None:
    parts = [f"event={name}"]
    if request is not None:
        parts.append(f"ip={_clean(request.client.host if request.client else 'unknown')}")
    parts.extend(f"{k}={_clean(v)}" for k, v in fields.items() if v is not None)
    logger.log(level, " ".join(parts))
