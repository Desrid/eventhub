FROM composer:2 AS composer
FROM php:8.5-fpm-bookworm
RUN apt-get update && apt-get install -y --no-install-recommends nginx libpq-dev libicu-dev libonig-dev unzip && docker-php-ext-install pdo_pgsql intl mbstring && rm -rf /var/lib/apt/lists/*
COPY --from=composer /usr/bin/composer /usr/local/bin/composer
WORKDIR /app
COPY apps/api/composer.json apps/api/composer.lock ./
RUN composer install --no-dev --no-interaction --prefer-dist --optimize-autoloader --no-scripts
COPY apps/api/ ./
RUN composer dump-autoload --classmap-authoritative --no-dev && mkdir -p var && chown -R www-data:www-data var && chmod +x start.sh && printf '[www]\npm.max_children = 24\npm.start_servers = 4\npm.min_spare_servers = 2\npm.max_spare_servers = 8\nclear_env = no\n' > /usr/local/etc/php-fpm.d/zz-eventhub.conf
EXPOSE 8000
CMD ["sh","/app/start.sh"]
