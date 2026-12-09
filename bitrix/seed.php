<?php

declare(strict_types=1);
if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit;
}
$_SERVER['DOCUMENT_ROOT'] = getenv('BITRIX_ROOT') ?: '/var/www/html';
define('NO_KEEP_STATISTIC', true);
define('NOT_CHECK_PERMISSIONS', true);
define('NO_AGENT_CHECK', true);
require $_SERVER['DOCUMENT_ROOT'].'/bitrix/modules/main/include/prolog_before.php';
if (!class_exists('EventHubBridge')) {
    require_once __DIR__.'/bridge.php';
}
// The current Bitrix authentication screen depends on the security/MFA classes,
// even when no second factor is configured for the demo administrator.
if (!Bitrix\Main\Loader::includeModule('security')) {
    require $_SERVER['DOCUMENT_ROOT'].'/bitrix/modules/security/install/index.php';
    $securityModule = new security();
    if (!$securityModule->InstallDB()) {
        throw new RuntimeException('Cannot install the Bitrix security module');
    }
    $securityModule->InstallFiles();
    if (!Bitrix\Main\Loader::includeModule('security')) {
        throw new RuntimeException('Cannot load the Bitrix security module');
    }
}
if (!Bitrix\Main\Loader::includeModule('iblock')) {
    require $_SERVER['DOCUMENT_ROOT'].'/bitrix/modules/iblock/install/index.php';
    $module = new iblock();
    if (!$module->InstallDB()) {
        throw new RuntimeException('Cannot install iblock');
    }$module->InstallFiles();
    Bitrix\Main\Loader::includeModule('iblock');
}
$db = Bitrix\Main\Application::getConnection();
$db->queryExecute('CREATE TABLE IF NOT EXISTS b_eventhub_sync(event_id INT PRIMARY KEY,revision BIGINT NOT NULL,pending TINYINT NOT NULL DEFAULT 1,attempts INT NOT NULL DEFAULT 0,last_error VARCHAR(255) NULL)');
if (!CIBlockType::GetByID('eventhub')->Fetch()) {
    $type = new CIBlockType();
    if (!$type->Add(['ID' => 'eventhub','SECTIONS' => 'N','IN_RSS' => 'N','SORT' => 100,'LANG' => ['ru' => ['NAME' => 'EventHub'],'en' => ['NAME' => 'EventHub']]])) {
        throw new RuntimeException($type->LAST_ERROR);
    }
}
function block(string $code, string $name): int
{
    $id = EventHubBridge::block($code);
    if ($id) {
        return $id;
    }$b = new CIBlock();
    $id = $b->Add(['ACTIVE' => 'Y','NAME' => $name,'CODE' => 'eventhub_'.$code,'IBLOCK_TYPE_ID' => 'eventhub','SITE_ID' => ['s1'],'GROUP_ID' => ['1' => 'X','2' => 'D']]);
    if (!$id) {
        throw new RuntimeException($b->LAST_ERROR);
    }return (int)$id;
}
$venues = block('venues', 'Площадки');
$speakers = block('speakers', 'Спикеры');
$events = block('events', 'Мероприятия');
function prop(int $block, string $code, string $name, string $type = 'S', array $options = []): void
{
    if (CIBlockProperty::GetList([], ['IBLOCK_ID' => $block,'CODE' => $code,'CHECK_PERMISSIONS' => 'N'])->Fetch()) {
        return;
    }$p = new CIBlockProperty();
    if (!$p->Add(array_merge(['IBLOCK_ID' => $block,'CODE' => $code,'NAME' => $name,'PROPERTY_TYPE' => $type,'ACTIVE' => 'Y','SORT' => 100], $options))) {
        throw new RuntimeException($p->LAST_ERROR);
    }
}
foreach (['TITLE_EN' => 'Название (EN)','CITY_RU' => 'Город','CITY_EN' => 'Город (EN)','ADDRESS_RU' => 'Адрес','ADDRESS_EN' => 'Адрес (EN)','TIMEZONE' => 'Часовой пояс IANA'] as $c => $n) {
    prop($venues, $c, $n);
}
foreach (['ROLE_RU' => 'Должность','ROLE_EN' => 'Должность (EN)','INITIALS' => 'Инициалы'] as $c => $n) {
    prop($speakers, $c, $n);
}
prop($speakers, 'PHOTO', 'Фотография спикера', 'F', ['FILE_TYPE' => 'jpg,jpeg,png,webp']);
foreach (['TITLE_EN' => 'Название (EN)','DESCRIPTION_EN' => 'Описание (EN)','TOPIC' => 'Тема: development / design / product / data','FORMAT' => 'Формат: conference / workshop / meetup','STARTS_AT' => 'Начало (RFC3339 с часовым поясом)','REGISTRATION_OPENS_AT' => 'Открытие записи (RFC3339)','ORGANIZER_EMAIL' => 'Email организатора','COVER' => 'Обложка: orbit / type / grid / wave / blocks / nodes','PROGRAM' => 'Программа: ЧЧ:ММ|Название RU|Title EN'] as $c => $n) {
    prop($events, $c, $n);
}
prop($events, 'CAPACITY', 'Вместимость', 'N');
prop($events, 'PRICE_RUB', 'Стоимость, ₽', 'N');
prop($events, 'VENUE', 'Площадка', 'E', ['LINK_IBLOCK_ID' => $venues]);
prop($events, 'SPEAKERS', 'Спикеры', 'E', ['LINK_IBLOCK_ID' => $speakers,'MULTIPLE' => 'Y']);
function element(int $block, string $code, string $name, array $props, string $description = ''): int
{
    $old = CIBlockElement::GetList([], ['IBLOCK_ID' => $block,'CODE' => $code,'CHECK_PERMISSIONS' => 'N'], false, false, ['ID'])->Fetch();
    if ($old) {
        return (int)$old['ID'];
    }$e = new CIBlockElement();
    $id = $e->Add(['IBLOCK_ID' => $block,'ACTIVE' => 'Y','CODE' => $code,'NAME' => $name,'DETAIL_TEXT' => $description,'DETAIL_TEXT_TYPE' => 'text','PROPERTY_VALUES' => $props]);
    if (!$id) {
        throw new RuntimeException($e->LAST_ERROR);
    }return (int)$id;
}
// These examples are created through Bitrix APIs. Symfony only receives its exported contract.
$seed = json_decode(file_get_contents(__DIR__.'/seed-content.json'), true, 512, JSON_THROW_ON_ERROR);
foreach ($seed as $data) {
    $venue = element($venues, 'venue-'.$data['slug'], $data['venue']['ru'], ['TITLE_EN' => $data['venue']['en'],'CITY_RU' => $data['city'],'CITY_EN' => $data['cityEn'],'ADDRESS_RU' => $data['address']['ru'],'ADDRESS_EN' => $data['address']['en'],'TIMEZONE' => $data['timezone']]);
    $ids = [];
    foreach ($data['speakers'] as $i => $s) {
        $ids[] = element($speakers, 'speaker-'.$data['slug'].'-'.$i, $s['name'], ['ROLE_RU' => $s['role']['ru'],'ROLE_EN' => $s['role']['en'],'INITIALS' => $s['initials']]);
    }element($events, $data['slug'], $data['title']['ru'], ['TITLE_EN' => $data['title']['en'],'DESCRIPTION_EN' => $data['description']['en'],'TOPIC' => $data['topic'],'FORMAT' => $data['format'],'STARTS_AT' => $data['startsAt'],'REGISTRATION_OPENS_AT' => $data['registrationOpensAt'],'CAPACITY' => $data['capacity'],'PRICE_RUB' => $data['price'] / 100,'ORGANIZER_EMAIL' => 'organizer@eventhub.test','COVER' => $data['cover'],'VENUE' => $venue,'SPEAKERS' => $ids,'PROGRAM' => implode("\n", array_map(fn ($p) => $p['time'].'|'.$p['title']['ru'].'|'.$p['title']['en'], $data['program']))], $data['description']['ru']);
}
EventHubBridge::changed();
echo "Bitrix content created\n";
