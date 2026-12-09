#!/bin/sh
set -eu
if [ "${1:-serve}" != serve ]; then
  until [ -f /var/www/html/.eventhub-ready ]; do sleep 2; done
  exec "$@"
fi
if [ ! -f /var/www/html/bitrix/modules/main/include.php ]; then
  cp -a /opt/bitrix-dist/. /var/www/html/
fi
mkdir -p /var/www/html/local/eventhub
cp /opt/eventhub/bridge.php /opt/eventhub/export.php /opt/eventhub/seed-content.json /var/www/html/local/eventhub/
chown -R www-data:www-data /var/www/html
apache2-foreground &
apache_pid=$!
trap 'kill "$apache_pid"; exit' TERM INT
if [ ! -f /var/www/html/.eventhub-ready ]; then
  python3 /opt/eventhub/install.py
  printf '%s\n' '<?php header("Location: /bitrix/admin/");' > /var/www/html/index.php
  php /opt/eventhub/seed.php
  php /opt/eventhub/install-speaker-photos.php --demo
  cp /opt/eventhub/init.php /var/www/html/bitrix/php_interface/init.php
  touch /var/www/html/.eventhub-ready
  chown -R www-data:www-data /var/www/html/local /var/www/html/bitrix/php_interface
fi
php /opt/eventhub/install-speaker-photos.php
wait "$apache_pid"
