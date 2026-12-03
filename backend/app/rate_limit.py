"""Limite de tentativas em memória (login e cadastro).

A API roda num worker só (ver Dockerfile), então um contador em memória basta.
Se um dia houver vários workers ou réplicas, troque por um contador compartilhado
(Redis), senão cada processo conta separado.

O IP vem de request.client.host: o uvicorn roda com --proxy-headers atrás do
Caddy, que reescreve o X-Forwarded-For com o IP real do cliente.
"""
import threading
import time
from collections import deque

import logging

from fastapi import HTTPException, Request, status

from . import audit


class RateLimiter:
    def __init__(self, max_attempts: int, window_seconds: int):
        self.max_attempts = max_attempts
        self.window_seconds = window_seconds
        self._hits: dict[str, deque[float]] = {}
        self._lock = threading.Lock()

    def _prune(self, key: str, now: float) -> deque[float]:
        hits = self._hits.get(key)
        if hits is None:
            return deque()
        while hits and hits[0] <= now - self.window_seconds:
            hits.popleft()
        if not hits:
            self._hits.pop(key, None)
        return hits

    def retry_after(self, key: str) -> int:
        """Segundos até liberar a chave; 0 se ainda não atingiu o limite."""
        now = time.monotonic()
        with self._lock:
            hits = self._prune(key, now)
            if len(hits) < self.max_attempts:
                return 0
            return max(1, int(hits[0] + self.window_seconds - now) + 1)

    def hit(self, key: str) -> None:
        now = time.monotonic()
        with self._lock:
            if len(self._hits) > 10_000:
                for k in list(self._hits):
                    self._prune(k, now)
            self._hits.setdefault(key, deque()).append(now)

    def reset(self, key: str) -> None:
        with self._lock:
            self._hits.pop(key, None)

    def clear(self) -> None:
        with self._lock:
            self._hits.clear()


# Falhas de login por IP + e-mail: freia a força bruta contra uma conta sem deixar
# que qualquer um bloqueie o login da vítima a partir de outro IP.
login_failures_per_account = RateLimiter(max_attempts=5, window_seconds=15 * 60)
# Falhas de login por IP, somando todas as contas: freia quem testa muitas contas.
login_failures_per_ip = RateLimiter(max_attempts=20, window_seconds=15 * 60)
# Cadastros por IP.
signups_per_ip = RateLimiter(max_attempts=10, window_seconds=60 * 60)

ALL_LIMITERS = (login_failures_per_account, login_failures_per_ip, signups_per_ip)


def client_ip(request: Request) -> str:
    return request.client.host if request.client else "unknown"


def raise_if_limited(limiter: RateLimiter, key: str, message: str) -> None:
    wait = limiter.retry_after(key)
    if wait:
        audit.event("rate_limited", level=logging.WARNING, key=key, retry_after=wait)
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=message,
            headers={"Retry-After": str(wait)},
        )
