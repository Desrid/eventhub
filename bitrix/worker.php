<?php

declare(strict_types=1);
$_SERVER['DOCUMENT_ROOT'] = getenv('BITRIX_ROOT') ?: '/var/www/html';
define('NO_KEEP_STATISTIC', true);
define('NOT_CHECK_PERMISSIONS', true);
define('NO_AGENT_CHECK', true);
require $_SERVER['DOCUMENT_ROOT'].'/bitrix/modules/main/include/prolog_before.php';
if (!class_exists('EventHubBridge')) {
    require_once __DIR__.'/bridge.php';
}
if (in_array('--once', $argv, true)) {
    echo EventHubBridge::flush()." snapshots sent\n";
    exit;
}
while (true) {
    EventHubBridge::flush();
    sleep(2);
}
