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
$block = EventHubBridge::block('speakers');
if (!$block) {
    throw new RuntimeException('Run the initial Bitrix seed first');
}
if (!CIBlockProperty::GetList([], ['IBLOCK_ID' => $block, 'CODE' => 'PHOTO', 'CHECK_PERMISSIONS' => 'N'])->Fetch()) {
    $property = new CIBlockProperty();
    if (!$property->Add(['IBLOCK_ID' => $block, 'CODE' => 'PHOTO', 'NAME' => 'Фотография спикера', 'PROPERTY_TYPE' => 'F', 'FILE_TYPE' => 'jpg,jpeg,png,webp', 'ACTIVE' => 'Y', 'SORT' => 110])) {
        throw new RuntimeException($property->LAST_ERROR);
    }
}
// Demo portraits belong only to the six explicitly named seed events.
// Existing uploads are preserved. Run without --demo to add only the upload field.
$updated = 0;
if (in_array('--demo', $argv, true)) {
    $seed = json_decode(file_get_contents(__DIR__.'/seed-content.json'), true, 512, JSON_THROW_ON_ERROR);
    foreach ($seed as $event) {
        foreach ($event['speakers'] as $index => $speaker) {
            $row = CIBlockElement::GetList([], ['IBLOCK_ID' => $block, '=CODE' => 'speaker-'.$event['slug'].'-'.$index, 'CHECK_PERMISSIONS' => 'N'], false, false, ['ID', 'IBLOCK_ID', 'PREVIEW_PICTURE'])->Fetch();
            if (!$row) {
                continue;
            }
            $properties = EventHubBridge::properties($row);
            if (!empty($properties['PHOTO']) || !empty($row['PREVIEW_PICTURE'])) {
                continue;
            }
            $path = __DIR__.'/demo-speaker-photos/'.$event['slug'].'-'.$index.'.jpg';
            if (!is_file($path)) {
                throw new RuntimeException('Missing demo portrait: '.$path);
            }
            CIBlockElement::SetPropertyValuesEx((int)$row['ID'], $block, ['PHOTO' => ['VALUE' => CFile::MakeFileArray($path), 'DESCRIPTION' => 'Демонстрационный AI-портрет']]);
            ++$updated;
        }
    }
}
EventHubBridge::changed();
echo 'Speaker photo upload ready; demo portraits added: '.$updated."\n";
