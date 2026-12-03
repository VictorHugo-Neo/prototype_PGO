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

## Cadastro de orientadores

Alunos se cadastram livremente. Orientadores precisam do código em
`ADVISOR_SIGNUP_CODE` no `.env` (vazio fecha o cadastro de orientador). Para
trocar o código: editar o `.env` e rodar `docker compose up -d api`. Quem já se
cadastrou não é afetado.

## Segurança

- A API sobe com `ENVIRONMENT=production` (no compose): recusa iniciar com
  `SECRET_KEY` fraca (menos de 32 caracteres) e desliga o Swagger (`/docs`).
- Os cabeçalhos de segurança (HSTS, CSP, nosniff etc.) estão em
  `deploy/Caddyfile`. O Caddy é compartilhado: ao mudar o bloco, copie-o para
  `/opt/caddy/Caddyfile` e rode `docker compose exec caddy caddy reload
  --config /etc/caddy/Caddyfile` em `/opt/caddy`.
- Envio por WhatsApp exige `WHATSAPP_API_KEY`; sem ela a API não chama a Evolution.
- `FORWARDED_ALLOW_IPS` no `.env` com a sub-rede da `pgo_edge`
  (`docker network inspect pgo_edge -f '{{(index .IPAM.Config 0).Subnet}}'`): só o
  Caddy informa o IP real do cliente, e outro container não consegue forjar o IP
  para escapar do limite de tentativas de login.

## Log de auditoria

Login (ok e falha), limite de tentativas atingido, cadastro, código de orientador
recusado, troca de senha e exclusão de conta saem no log da API com `[AUDIT]`:

```bash
docker logs pgo_api 2>&1 | grep AUDIT
```

## Backup

`deploy/backup.sh` gera dump do banco e cópia dos arquivos em `/opt/pgo/backups`
(14 dias). Agendado no crontab do root às 3h15.

## WhatsApp

Envio pela Evolution API (`evolution` + `evolution_redis` no compose, perfil
`whatsapp`). Os dois ficam só na rede interna `pgo_net`; a API fala direto com
`http://pgo_evolution:8080`, sem o microserviço `services/whatsapp-notifier`.
A Evolution usa o banco `evolution` dentro do `pgo_db` e não guarda mensagens,
conversas nem contatos do número pareado.

No `.env`:

```bash
COMPOSE_PROFILES=whatsapp
WHATSAPP_API_URL=http://pgo_evolution:8080
WHATSAPP_API_KEY=<openssl rand -hex 32>
```

Instalação (uma vez):

```bash
docker exec pgo_db createdb -U pgo evolution
cd /opt/pgo && docker compose up -d
```

Parear o número (instância `pgo`): criar a instância e ler o QR code pelo
WhatsApp em **Aparelhos conectados > Conectar um aparelho**:

```bash
K=$(grep ^WHATSAPP_API_KEY= .env | cut -d= -f2)
E="docker exec pgo_api python -c"
# criar
$E "import httpx;print(httpx.post('http://pgo_evolution:8080/instance/create',headers={'apikey':'$K'},json={'instanceName':'pgo','integration':'WHATSAPP-BAILEYS','qrcode':True,'groupsIgnore':True,'readMessages':False,'syncFullHistory':False}).text[:300])"
# QR code de novo / estado da conexão
$E "import httpx;print(httpx.get('http://pgo_evolution:8080/instance/connect/pgo',headers={'apikey':'$K'}).text[:300])"
$E "import httpx;print(httpx.get('http://pgo_evolution:8080/instance/connectionState/pgo',headers={'apikey':'$K'}).text)"
```

Se um dia o microserviço `services/whatsapp-notifier` for usado, ele exige o
token compartilhado: `NOTIFIER_TOKEN` no serviço e o mesmo valor em
`WHATSAPP_SERVICE_TOKEN` na API (`openssl rand -hex 32`). Sem token ele responde
503 nas rotas de envio.

Para desligar, tire `COMPOSE_PROFILES` e `WHATSAPP_API_URL` do `.env` e rode
`docker compose up -d api && docker stop pgo_evolution pgo_evolution_redis`.
