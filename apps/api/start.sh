#!/bin/sh
set -eu
php bin/console migrate
php bin/console seed-users
php-fpm -D
exec nginx -c /app/nginx.conf -g 'daemon off;'
