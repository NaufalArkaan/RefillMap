# RefillMap Monorepo Root Dockerfile — Builds the Laravel Backend (backend/)
# Allows PaaS platforms like Skalo to deploy directly from the monorepo root
# without requiring a separate repository or Root Directory setting.

FROM php:8.3-apache

ENV PORT=8080 \
    APACHE_DOCUMENT_ROOT=/var/www/html/public \
    COMPOSER_ALLOW_SUPERUSER=1

# Install system dependencies and PHP extensions (PostgreSQL, MySQL, GD/WebP, Zip, Intl, OPcache)
RUN apt-get update && apt-get install -y --no-install-recommends \
    git \
    unzip \
    libpq-dev \
    libzip-dev \
    libonig-dev \
    libicu-dev \
    libpng-dev \
    libjpeg62-turbo-dev \
    libfreetype6-dev \
    libwebp-dev \
    && docker-php-ext-configure gd --with-freetype --with-jpeg --with-webp \
    && docker-php-ext-install -j$(nproc) \
        pdo_pgsql \
        pgsql \
        pdo_mysql \
        mbstring \
        bcmath \
        intl \
        zip \
        gd \
        opcache \
    && a2enmod rewrite headers \
    && echo "ServerName localhost" > /etc/apache2/conf-available/servername.conf \
    && a2enconf servername \
    && rm -rf /var/lib/apt/lists/*

# Copy Composer binary from official image (runs on the exact same PHP 8.3 runtime)
COPY --from=composer:2 /usr/bin/composer /usr/bin/composer

WORKDIR /var/www/html

# Copy PHP & Apache production configs
COPY backend/docker/php.ini /usr/local/etc/php/conf.d/99-refillmap.ini
COPY backend/docker/apache.conf /etc/apache2/sites-available/000-default.conf
COPY backend/docker/entrypoint.sh /usr/local/bin/entrypoint.sh
RUN sed -i 's/\r$//' /usr/local/bin/entrypoint.sh \
    && chmod +x /usr/local/bin/entrypoint.sh

# Install Composer dependencies first for optimal Docker layer caching
COPY backend/composer.json backend/composer.lock ./
RUN composer install \
    --no-dev \
    --no-interaction \
    --no-progress \
    --prefer-dist \
    --optimize-autoloader \
    --no-scripts

# Copy Laravel backend source
COPY backend/ /var/www/html

# Prepare writable directories, optimize autoloader, discover packages, and clean Composer cache
RUN mkdir -p \
        storage/app/public/refill-points \
        storage/app/public/reports \
        storage/framework/cache/data \
        storage/framework/sessions \
        storage/framework/views \
        storage/logs \
        bootstrap/cache \
    && composer dump-autoload --optimize --no-dev --no-interaction \
    && php artisan package:discover --ansi \
    && chown -R www-data:www-data /var/www/html/storage /var/www/html/bootstrap/cache \
    && chmod -R ug+rwx /var/www/html/storage /var/www/html/bootstrap/cache \
    && rm -rf /root/.composer /usr/bin/composer

EXPOSE 8080

ENTRYPOINT ["/usr/local/bin/entrypoint.sh"]
