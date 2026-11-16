<?php

declare(strict_types=1);
require dirname(__DIR__).'/vendor/autoload.php';
$db = new App\Db();
$u = $db->one("SELECT * FROM users WHERE email='tester@eventhub.test'");
try {
    $result = (new App\Registration($db))->create($u, ['eventId' => 'race','attendees' => [['name' => 'Race '.$argv[1],'email' => 'race'.$argv[1].'@eventhub.test']]], 'race-key-'.$argv[1]);
    echo json_encode(['status' => 'created','id' => $result['id']]);
} catch (App\Problem $e) {
    echo json_encode(['status' => $e->problemCode]);
}
