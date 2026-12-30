#!/bin/sh
set -e

PORT="${PORT:-8080}"

# Configure Apache to listen on the runtime $PORT provided by PaaS (default 8080)
sed -ri "s/Listen [0-9]+/Listen ${PORT}/g" /etc/apache2/ports.conf
sed -ri "s/<VirtualHost \*:[0-9]+>/<VirtualHost *:${PORT}>/g" /etc/apache2/sites-available/000-default.conf

# Ensure Laravel writable directories exist with proper permissions
mkdir -p \
    /var/www/html/storage/app/public/refill-points \
    /var/www/html/storage/app/public/reports \
    /var/www/html/storage/framework/cache/data \
    /var/www/html/storage/framework/sessions \
    /var/www/html/storage/framework/views \
    /var/www/html/storage/logs \
    /var/www/html/bootstrap/cache

chown -R www-data:www-data /var/www/html/storage /var/www/html/bootstrap/cache
chmod -R ug+rwx /var/www/html/storage /var/www/html/bootstrap/cache

# Ensure public/storage symlink exists for uploaded images
rm -f /var/www/html/public/storage
php artisan storage:link --no-interaction || true

# Clear and rebuild caches using runtime environment variables
php artisan config:clear --no-interaction || true
php artisan route:clear --no-interaction || true
php artisan view:clear --no-interaction || true

if [ -n "${APP_KEY:-}" ]; then
    php artisan config:cache --no-interaction
    php artisan route:cache --no-interaction
else
    echo "[RefillMap] WARNING: APP_KEY is not set! Set APP_KEY in environment variables."
fi

# Optionally run database migrations on startup (default: true)
if [ "${RUN_MIGRATIONS:-true}" = "true" ]; then
    echo "[RefillMap] Running database migrations..."
    ATTEMPT=1
    MAX_ATTEMPTS=5
    until php artisan migrate --force --no-interaction; do
        if [ "${ATTEMPT}" -ge "${MAX_ATTEMPTS}" ]; then
            echo "[RefillMap] Database migration failed after ${MAX_ATTEMPTS} attempts."
            exit 1
        fi
        echo "[RefillMap] Database not ready yet (attempt ${ATTEMPT}/${MAX_ATTEMPTS}), retrying in 3s..."
        ATTEMPT=$((ATTEMPT + 1))
        sleep 3
    done
fi

# Optionally run idempotent seeders on first deploy (set RUN_SEEDERS=true)
if [ "${RUN_SEEDERS:-false}" = "true" ]; then
    echo "[RefillMap] Running database seeders..."
    php artisan db:seed --force --no-interaction
fi

echo "[RefillMap] Starting Apache on port ${PORT}..."
exec apache2-foreground
