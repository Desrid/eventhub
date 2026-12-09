<?php

// Loaded by Bitrix init.php and CLI bootstrap. No attendee or payment data is stored here.
declare(strict_types=1);
use Bitrix\Main\Application;
use Bitrix\Main\Loader;

final class EventHubBridge
{
    public static function block(string $code): int
    {
        Loader::includeModule('iblock');
        $row = CIBlock::GetList([], ['CODE' => 'eventhub_'.$code,'CHECK_PERMISSIONS' => 'N'])->Fetch();
        return (int)($row['ID'] ?? 0);
    }
    public static function properties(array $element): array
    {
        $result = [];
        $q = CIBlockElement::GetProperty((int)$element['IBLOCK_ID'], (int)$element['ID'], [], []);
        while ($p = $q->Fetch()) {
            $result[$p['CODE']] = $p['VALUE'];
        }return $result;
    }
    public static function changed(): void
    {
        // The Bitrix request only records durable work; the bridge worker performs HTTP later.
        $id = self::block('events');
        if (!$id) {
            return;
        }$db = Application::getConnection();
        $q = CIBlockElement::GetList([], ['IBLOCK_ID' => $id,'CHECK_PERMISSIONS' => 'N'], false, false, ['ID']);
        while ($e = $q->Fetch()) {
            $eventId = (int)$e['ID'];
            $db->queryExecute("INSERT INTO b_eventhub_sync(event_id,revision,pending) VALUES($eventId,1,1) ON DUPLICATE KEY UPDATE revision=revision+1,pending=1");
        }
    }
    public static function snapshot(array $event): array
    {
        $p = self::properties($event);
        $venue = CIBlockElement::GetList([], ['ID' => (int)$p['VENUE'],'CHECK_PERMISSIONS' => 'N'], false, false, ['*'])->Fetch();
        if (!$venue) {
            throw new RuntimeException('Event venue is missing');
        }$v = self::properties($venue);
        $speakers = [];
        $speakerIds = [];
        $q = CIBlockElement::GetProperty((int)$event['IBLOCK_ID'], (int)$event['ID'], [], ['CODE' => 'SPEAKERS']);
        while ($s = $q->Fetch()) {
            if ($s['VALUE']) {
                $speakerIds[] = (int)$s['VALUE'];
            }
        }
        foreach ($speakerIds as $id) {
            $s = CIBlockElement::GetList([], ['ID' => $id,'CHECK_PERMISSIONS' => 'N'], false, false, ['*'])->Fetch();
            if (!$s) {
                continue;
            }$sp = self::properties($s);
            $speaker = ['name' => $s['NAME'],'role' => ['ru' => $sp['ROLE_RU'],'en' => $sp['ROLE_EN']],'initials' => $sp['INITIALS']];
            $photo = CFile::GetPath((int)(($sp['PHOTO'] ?? 0) ?: ($s['PREVIEW_PICTURE'] ?? 0)));
            if ($photo) {
                $speaker['photoUrl'] = rtrim(getenv('BITRIX_PUBLIC_URL') ?: 'http://localhost:8088', '/').$photo;
            }
            $speakers[] = $speaker;
        }
        $program = [];
        foreach (explode("\n", (string)($p['PROGRAM'] ?? '')) as $line) {
            if (trim($line) === '') {
                continue;
            }$parts = explode('|', $line, 3);
            if (count($parts) !== 3) {
                throw new RuntimeException('Program line must be HH:MM|RU|EN');
            }$program[] = ['time' => trim($parts[0]),'title' => ['ru' => trim($parts[1]),'en' => trim($parts[2])]];
        }
        $revision = Application::getConnection()->query('SELECT revision FROM b_eventhub_sync WHERE event_id='.(int)$event['ID'])->fetch();
        return ['id' => 'bx-'.$event['ID'],'slug' => $event['CODE'],'version' => (int)($revision['revision'] ?? 1),'title' => ['ru' => $event['NAME'],'en' => $p['TITLE_EN']],'description' => ['ru' => $event['DETAIL_TEXT'],'en' => $p['DESCRIPTION_EN']],'city' => $v['CITY_RU'],'cityEn' => $v['CITY_EN'],'topic' => $p['TOPIC'],'format' => $p['FORMAT'],'startsAt' => $p['STARTS_AT'],'timezone' => $v['TIMEZONE'],'registrationOpensAt' => $p['REGISTRATION_OPENS_AT'],'capacity' => (int)$p['CAPACITY'],'price' => (int)round((float)$p['PRICE_RUB'] * 100),'venue' => ['ru' => $venue['NAME'],'en' => $v['TITLE_EN']],'address' => ['ru' => $v['ADDRESS_RU'],'en' => $v['ADDRESS_EN']],'cover' => $p['COVER'],'speakers' => $speakers,'program' => $program,'organizerEmail' => $p['ORGANIZER_EMAIL'],'published' => $event['ACTIVE'] === 'Y'];
    }
    public static function items(): array
    {
        Loader::includeModule('iblock');
        $items = [];
        $q = CIBlockElement::GetList(['ID' => 'ASC'], ['IBLOCK_ID' => self::block('events'),'CHECK_PERMISSIONS' => 'N'], false, false, ['ID','IBLOCK_ID','NAME','CODE','DETAIL_TEXT','ACTIVE']);
        while ($e = $q->Fetch()) {
            $items[] = self::snapshot($e);
        }return $items;
    }
    public static function flush(): int
    {
        Loader::includeModule('iblock');
        $db = Application::getConnection();
        $count = 0;
        $pending = $db->query('SELECT event_id,revision FROM b_eventhub_sync WHERE pending=1 ORDER BY event_id LIMIT 100');
        while ($row = $pending->fetch()) {
            try {
                $e = CIBlockElement::GetList([], ['ID' => (int)$row['event_id'],'CHECK_PERMISSIONS' => 'N'], false, false, ['*'])->Fetch();
                if (!$e) {
                    continue;
                }$snapshot = self::snapshot($e);
                $secret = getenv('CONTENT_SYNC_SECRET');
                $url = getenv('EVENTHUB_CONTENT_URL');
                if (!$secret || !$url) {
                    throw new RuntimeException('Content synchronization is not configured');
                }$http = new Bitrix\Main\Web\HttpClient(['socketTimeout' => 5,'streamTimeout' => 8]);
                $http->setHeader('Content-Type', 'application/json');
                $http->setHeader('X-Content-Secret', $secret);
                $http->post($url, json_encode($snapshot, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE));
                if ($http->getStatus() !== 200) {
                    throw new RuntimeException('Content API returned '.$http->getStatus());
                }$db->queryExecute('UPDATE b_eventhub_sync SET pending=0,last_error=NULL WHERE event_id='.(int)$row['event_id'].' AND revision='.(int)$snapshot['version']);
                $count++;
            } catch (Throwable $e) {
                $error = $db->getSqlHelper()->forSql(get_class($e));
                $db->queryExecute("UPDATE b_eventhub_sync SET attempts=attempts+1,last_error='$error' WHERE event_id=".(int)$row['event_id']);
                error_log(json_encode(['service' => 'bitrix-sync','eventId' => (int)$row['event_id'],'error' => get_class($e)]));
            }
        }
        return $count;
    }
}
