FROM php:8.5-apache-bookworm
ARG BITRIX_ARCHIVE_URL=https://www.1c-bitrix.ru/download/business_encode.tar.gz
ARG BITRIX_ARCHIVE_SHA256=776874b8d45ebae148d50a37b7059a8296dacc8ffc6e910fb4d49295910a268e
RUN apt-get update && apt-get install -y --no-install-recommends curl python3 libicu-dev libonig-dev libpng-dev libjpeg62-turbo-dev libfreetype6-dev libzip-dev && docker-php-ext-configure gd --with-freetype --with-jpeg && docker-php-ext-install mysqli pdo_mysql mbstring intl gd zip && a2enmod rewrite && rm -rf /var/lib/apt/lists/*
RUN printf 'short_open_tag=On\nmemory_limit=512M\ndate.timezone=UTC\nopcache.revalidate_freq=0\ndisplay_errors=Off\n' > /usr/local/etc/php/conf.d/bitrix.ini
RUN mkdir /opt/bitrix-dist && curl -fsSL "$BITRIX_ARCHIVE_URL" -o /tmp/bitrix.tar.gz && echo "$BITRIX_ARCHIVE_SHA256  /tmp/bitrix.tar.gz" | sha256sum -c - && tar -xzf /tmp/bitrix.tar.gz -C /opt/bitrix-dist && rm /tmp/bitrix.tar.gz
COPY bitrix/ /opt/eventhub/
RUN chmod +x /opt/eventhub/entrypoint.sh
ENTRYPOINT ["/opt/eventhub/entrypoint.sh"]
CMD ["serve"]
