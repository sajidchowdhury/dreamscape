# Docker — local test environment

Run the whole DREAMSCAPE stack on your own PC with **one command**. No local
Node.js, PHP, Composer or MySQL installation is needed — only Docker.

> Prerequisite: Docker Desktop (Windows / macOS) or Docker Engine + Compose v2
> (Linux). Check with `docker compose version`.

## Quick start

```bash
git clone https://github.com/sajidchowdhury/dreamscape.git   # or: git pull
cd dreamscape
docker compose up --build
```

The first build takes roughly 5–10 minutes (web production build + composer
dependency resolution). Subsequent starts are fast. When the stack is up:

| What | Where | Notes |
|---|---|---|
| **Web app (3D world)** | <http://localhost:3000> | Phase 1 world + `/city/feni` + `/city/feni/interior` |
| **API health** | <http://localhost:8000/api/v1/health> | also `GET /api/v1/cities`, `/cities/feni/pois`, … |
| **Filament admin** | <http://localhost:8000/admin> | `admin@example.test` / `change-me-locally` |
| **MySQL** | `localhost:3306` | app user `dreamscape` / `secret` — root / `root` |

What happens on `up`: MySQL starts first; the API container waits for it,
generates an `APP_KEY` (persisted so logins survive restarts), runs
`migrate --seed` (every seeder is idempotent), then serves on port 8000; the
web container runs the Next.js production build on port 3000. Data lives in
the named volumes `mysql-data` and `api-state`.

## Everyday commands

| Task | Command |
|---|---|
| Stop the stack (keeps data) | `docker compose down` |
| Stop and wipe everything (fresh DB) | `docker compose down -v` |
| Rebuild after pulling new code | `docker compose up --build` |
| Rebuild one image only | `docker compose build web` (or `api`) |
| Follow logs | `docker compose logs -f api` / `web` |
| Run one-off artisan commands | `docker compose exec api php artisan tinker` |
| Run the API test suite | `docker compose exec api php artisan test` |

## Configuration overrides

Create a `.env` file next to `docker-compose.yml` (the compose file reads it
automatically). All variables are optional:

| Variable | Default | What it changes |
|---|---|---|
| `WEB_PORT` | `3000` | host port of the web app |
| `API_PORT` | `8000` | host port of the API / Filament |
| `MYSQL_PORT` | `3306` | host port of MySQL |
| `DB_DATABASE` | `dreamscape` | database name |
| `DB_USERNAME` / `DB_PASSWORD` | `dreamscape` / `secret` | app DB user |
| `MYSQL_ROOT_PASSWORD` | `root` | MySQL root password |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | `admin@example.test` / `change-me-locally` | Filament login (seeded on start) |
| `NEXT_PUBLIC_API_URL` | `http://localhost:8000` | API URL baked into the web build — change it if you move the API port, then run `docker compose build web` |

## Files

| File | Purpose |
|---|---|
| `docker-compose.yml` | the stack definition (web + api + mysql) |
| `apps/web/Dockerfile` | Next.js build + `next start` (context = repo root) |
| `apps/api/Dockerfile` | PHP 8.3 + Laravel deps + `artisan serve` (context = `apps/api`) |
| `apps/api/docker/entrypoint.sh` | APP_KEY bootstrap, DB wait, migrate + seed, serve |
| `.dockerignore`, `apps/api/.dockerignore` | keep images small and env files out |

## Scope and security notes

This stack is **for local testing only**. It ships dev-grade defaults:
`APP_DEBUG=true`, dev admin credentials, `php artisan serve` (single-node dev
server, no TLS), and the OSM raster basemap used for demos (ADR-004). It is
not a production deployment — the deployment phase of the build plan (nginx,
CI/CD to a host, self-hosted vector tiles) comes later.
