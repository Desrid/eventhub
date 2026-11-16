<?php

declare(strict_types=1);
define('NO_KEEP_STATISTIC', true);
define('NOT_CHECK_PERMISSIONS', true);
define('NO_AGENT_CHECK', true);
require $_SERVER['DOCUMENT_ROOT'].'/bitrix/modules/main/include/prolog_before.php';
require_once __DIR__.'/bridge.php';
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
$secret = getenv('CONTENT_SYNC_SECRET');
if (!$secret || !hash_equals($secret, $_SERVER['HTTP_X_CONTENT_SECRET'] ?? '')) {
    http_response_code(401);
    echo json_encode(['code' => 'unauthorized']);
    exit;
}
try {
    echo json_encode(['contractVersion' => 1,'items' => EventHubBridge::items()], JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE);
} catch (Throwable $e) {
    http_response_code(503);
    echo json_encode(['code' => 'content_unavailable']);
}
