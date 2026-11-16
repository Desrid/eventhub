#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
test -f .env || cp .env.example .env
docker compose -f docker-compose.yml -f compose.product.yml up -d --build
printf '%s\n' 'Web: http://localhost:3000 | Bitrix: http://localhost:8088/bitrix/admin/ | Mail: http://localhost:8025'
