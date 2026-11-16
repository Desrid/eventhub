<?php

declare(strict_types=1);
if (PHP_SAPI !== 'cli' || getenv('EVENTHUB_ALLOW_CONTENT_TEST') !== '1') {
    throw new RuntimeException('Run only against the local demo with EVENTHUB_ALLOW_CONTENT_TEST=1');
}
$_SERVER['DOCUMENT_ROOT'] = getenv('BITRIX_ROOT') ?: '/var/www/html';
define('NO_KEEP_STATISTIC', true);
define('NOT_CHECK_PERMISSIONS', true);
define('NO_AGENT_CHECK', true);
require $_SERVER['DOCUMENT_ROOT'].'/bitrix/modules/main/include/prolog_before.php';
if (!class_exists('EventHubBridge')) {
    require __DIR__.'/bridge.php';
}
Bitrix\Main\Loader::includeModule('iblock');
$event = CIBlockElement::GetList([], ['IBLOCK_ID' => EventHubBridge::block('events'),'CODE' => 'design-systems','CHECK_PERMISSIONS' => 'N'], false, false, ['ID','IBLOCK_ID','ACTIVE'])->Fetch();
if (!$event) {
    throw new RuntimeException('Seeded demo event is missing');
}
$original = EventHubBridge::properties($event);
$id = (int)$event['ID'];
$url = (getenv('EVENTHUB_API_URL') ?: 'http://127.0.0.1:8000').'/api/v1/events';
$find = static function () use ($url, $id) {
    $data = json_decode(file_get_contents($url), true, 512, JSON_THROW_ON_ERROR);
    foreach ($data['items'] as $item) {
        if ($item['id'] === 'bx-'.$id) {
            return $item;
        }
    }return null;
};
$wait = static function (callable $predicate) use ($find) {
    $start = microtime(true);
    do {
        if ($predicate($find())) {
            return round((microtime(true) - $start) * 1000);
        }usleep(200000);
    } while (microtime(true) - $start < 15);
    throw new RuntimeException('Content did not synchronize in 15 seconds');
};
$element = new CIBlockElement();
try {
    CIBlockElement::SetPropertyValuesEx($id, (int)$event['IBLOCK_ID'], ['CAPACITY' => (int)$original['CAPACITY'] + 1]);
    $capacityMs = $wait(fn ($e) => $e && $e['capacity'] === (int)$original['CAPACITY'] + 1);
    if (!$element->Update($id, ['ACTIVE' => 'N'])) {
        throw new RuntimeException($element->LAST_ERROR);
    }$unpublishMs = $wait(fn ($e) => $e === null);
} finally {
    CIBlockElement::SetPropertyValuesEx($id, (int)$event['IBLOCK_ID'], ['CAPACITY' => $original['CAPACITY']]);
    $element->Update($id, ['ACTIVE' => $event['ACTIVE']]);
}
$restoreMs = $wait(fn ($e) => $e && $e['capacity'] === (int)$original['CAPACITY']);
echo json_encode(['passed' => 3,'capacityUpdateMs' => $capacityMs,'unpublishMs' => $unpublishMs,'restoreMs' => $restoreMs], JSON_PRETTY_PRINT)."\n";
