#!/bin/sh
# Container entrypoint for the Laravel API (local Docker test environment).
# Generates a stable APP_KEY, waits for MySQL, migrates + seeds, then serves.

set -e

STATE_DIR="${DOCKER_STATE_DIR:-/var/lib/dreamscape}"
KEY_FILE="$STATE_DIR/app.key"

# 1) APP_KEY: reuse the key persisted in the state volume across restarts;
#    generate one on first run. Sessions/cookies survive `compose down` + `up`.
if [ -z "${APP_KEY:-}" ]; then
    if [ -s "$KEY_FILE" ]; then
        APP_KEY="$(cat "$KEY_FILE")"
    else
        APP_KEY="base64:$(php -r 'echo base64_encode(random_bytes(32));')"
        printf '%s' "$APP_KEY" > "$KEY_FILE"
    fi
    export APP_KEY
fi

# 2) Wait for MySQL (compose already orders startup via healthcheck; this is
#    belt and braces against slow first-time initialization).
echo "docker-entrypoint: waiting for database at ${DB_HOST:-mysql}:${DB_PORT:-3306}..."
tries=0
until php -r 'try { new PDO(sprintf("mysql:host=%s;port=%s", getenv("DB_HOST") ?: "mysql", getenv("DB_PORT") ?: "3306"), getenv("DB_USERNAME") ?: "dreamscape", getenv("DB_PASSWORD") ?: "secret"); } catch (Throwable $e) { exit(1); }' >/dev/null 2>&1; do
    tries=$((tries + 1))
    if [ "$tries" -ge 60 ]; then
        echo "docker-entrypoint: database not reachable after 120s, aborting." >&2
        exit 1
    fi
    sleep 2
done

# 3) Migrations + seeders on every start. Every seeder is idempotent
#    (upsert / firstOrCreate / delete-then-insert), so this is safe to re-run.
#    Never migrate:fresh here — it destroys local data.
php artisan migrate --force --seed

# 4) Public storage symlink (no-op when it already exists).
php artisan storage:link >/dev/null 2>&1 || true

echo "docker-entrypoint: API ready — http://localhost:8000 (admin panel: /admin)"
exec php artisan serve --host=0.0.0.0 --port=8000
