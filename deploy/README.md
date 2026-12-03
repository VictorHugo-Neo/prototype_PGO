# Deploy do PGO (pgo.tearweb.com)

Roda no servidor compartilhado do tearweb, no mesmo padrão dos outros projetos:
código em `/opt/pgo` (clone deste repositório), containers via Docker Compose
e HTTPS pelo Caddy de `/opt/caddy`.

| Serviço (compose) | Container | Função | Rede |
|-------------------|-----------|--------|------|
| `web` | `pgo_web` | Nginx com o build do React | `pgo_edge` |
| `api` | `pgo_api` | FastAPI (uvicorn) | `pgo_edge`, `pgo_net` |
| `db`  | `pgo_db`  | PostgreSQL 16 | `pgo_net` (interna) |

Os comandos do `docker compose` usam o nome do serviço (`web`), não o do container (`pgo_web`).

O Caddy encaminha `/api/*` para `pgo_api` (removendo o prefixo) e o resto para `pgo_web`.
Avatares e anexos ficam no volume `pgo_static`.

## Atualizar

```bash
cd /opt/pgo && git pull && docker compose up -d --build
```

Se a mudança for só no frontend, refaça apenas o `web`, sem reiniciar a API e o banco:

```bash
cd /opt/pgo && git pull && docker compose up -d --build --no-deps web
```

## Instalação inicial

1. DNS (Locaweb): registro `A` `pgo` → `178.104.215.153`.
2. `docker network create pgo_edge`
3. `git clone https://github.com/VictorHugo-Neo/prototype_PGO.git /opt/pgo`
4. `.env` a partir de `deploy/.env.example`, com `chmod 600` e segredos de `openssl rand -hex 32`.
5. `docker compose up -d --build`
6. No Caddy: adicionar `pgo_edge` às redes em `/opt/caddy/docker-compose.yml`,
   colar `deploy/Caddyfile` no fim de `/opt/caddy/Caddyfile` e rodar
   `docker compose up -d` em `/opt/caddy` (recria o Caddy com a nova rede).

## Backup

`deploy/backup.sh` gera dump do banco e cópia dos arquivos em `/opt/pgo/backups`
(14 dias). Agendado no crontab do root às 3h15.

## WhatsApp

Desligado: o notifier e a Evolution API não sobem. As notificações pela
plataforma funcionam normalmente. Para ligar, defina `WHATSAPP_SERVICE_URL` /
`WHATSAPP_API_URL` no `.env` e suba os serviços de `services/whatsapp-notifier`.
