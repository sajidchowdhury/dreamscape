# syntax=docker/dockerfile:1
# Local test image for apps/api (Laravel 13 + Filament 4, served by
# `php artisan serve`). Build context = apps/api.

FROM php:8.3-cli

# PHP extensions required by Laravel 13 + Filament 4 beyond the base image
# (mbstring, xml, ctype, fileinfo, sqlite etc. already ship with php:8.3-cli).
RUN apt-get update \
    && apt-get install -y --no-install-recommends \
        git unzip libicu-dev libzip-dev libpng-dev libfreetype6-dev libjpeg62-turbo-dev \
    && docker-php-ext-configure gd --with-freetype --with-jpeg \
    && docker-php-ext-install -j"$(nproc)" pdo_mysql bcmath intl zip gd opcache \
    && rm -rf /var/lib/apt/lists/*

COPY --from=composer:2 /usr/bin/composer /usr/bin/composer

WORKDIR /var/www/html

# Dependencies first for layer caching. No composer.lock is committed yet
# (same policy as CI: resolve from composer.json).
COPY composer.json ./
RUN composer update --prefer-dist --no-interaction --no-progress --no-scripts

# Application source + entrypoint
COPY . .
COPY docker/entrypoint.sh /usr/local/bin/docker-entrypoint

# Normalize CRLF -> LF before chmod: Windows checkouts (git core.autocrlf=true)
# deliver the script with \r\n endings, which breaks the `#!/bin/sh` shebang
# inside the container ("exec ... no such file or directory" restart loop).
RUN sed -i 's/\r$//' /usr/local/bin/docker-entrypoint \
    && chmod +x /usr/local/bin/docker-entrypoint \
    && composer dump-autoload --optimize \
    && php artisan package:discover --ansi \
    ; php artisan storage:link || true \
    ; chown -R www-data:www-data storage bootstrap/cache \
    && mkdir -p /var/lib/dreamscape \
    && chown www-data:www-data /var/lib/dreamscape

USER www-data
EXPOSE 8000
ENTRYPOINT ["/usr/local/bin/docker-entrypoint"]
