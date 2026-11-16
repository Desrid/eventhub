<?php

require_once $_SERVER['DOCUMENT_ROOT'].'/local/eventhub/bridge.php';
AddEventHandler('iblock', 'OnAfterIBlockElementAdd', [EventHubBridge::class,'changed']);
AddEventHandler('iblock', 'OnAfterIBlockElementUpdate', [EventHubBridge::class,'changed']);
AddEventHandler('iblock', 'OnAfterIBlockElementSetPropertyValuesEx', [EventHubBridge::class,'changed']);
