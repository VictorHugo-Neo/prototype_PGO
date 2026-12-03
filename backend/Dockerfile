FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1

WORKDIR /app

COPY requirements.txt .
RUN pip install -r requirements.txt

COPY app ./app

# Avatares e anexos ficam em /app/static, montado como volume pelo compose.
RUN useradd --system --uid 10001 --home /app pgo \
    && mkdir -p static/avatars static/uploads \
    && chown -R pgo:pgo /app/static
USER pgo

EXPOSE 8000

# De quem aceitar X-Forwarded-For vem de FORWARDED_ALLOW_IPS (lida pelo uvicorn; ver docker-compose.yml).
# Um worker só: init_db() roda no import e altera o esquema; vários workers disputariam essa etapa.
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000", "--proxy-headers", "--no-server-header"]
