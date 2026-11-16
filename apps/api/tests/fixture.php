<?php

declare(strict_types=1);
function fixture(string $id, array $override = []): array
{
    return array_replace(['id' => $id,'slug' => $id,'version' => 1,'title' => ['ru' => 'Тест транзакций','en' => 'Transaction test'],'description' => ['ru' => 'Изолированная проверка контракта, не контент каталога.','en' => 'Isolated contract test, not catalogue content.'],'city' => 'Москва','cityEn' => 'Moscow','topic' => 'development','format' => 'workshop','startsAt' => gmdate('Y-m-d\TH:i:s\Z', time() + 7 * 86400),'timezone' => 'Europe/Moscow','registrationOpensAt' => gmdate('Y-m-d\TH:i:s\Z', time() - 86400),'capacity' => 1,'price' => 0,'venue' => ['ru' => 'Тестовая площадка','en' => 'Test venue'],'address' => ['ru' => 'Тестовый адрес','en' => 'Test address'],'cover' => 'grid','speakers' => [],'program' => [],'organizerEmail' => 'organizer@eventhub.test','published' => true], $override);
}
