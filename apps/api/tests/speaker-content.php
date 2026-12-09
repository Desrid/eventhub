<?php

declare(strict_types=1);
require __DIR__.'/../src/Problem.php';
require __DIR__.'/../src/Content.php';
require __DIR__.'/fixture.php';
$event = fixture('speaker-photo', ['speakers' => [['name' => 'Demo speaker', 'initials' => 'DS', 'role' => ['ru' => 'Спикер', 'en' => 'Speaker']]]]);
App\Content::validate($event);
foreach (['http://localhost:8088/upload/speaker.jpg', 'https://cms.example.org/upload/speaker.webp', '/media/speakers/demo.webp'] as $url) {
    $event['speakers'][0]['photoUrl'] = $url;
    App\Content::validate($event);
}
foreach (['javascript:alert(1)', '//untrusted.test/photo.jpg', 42, str_repeat('x', 2049)] as $invalid) {
    $event['speakers'][0]['photoUrl'] = $invalid;
    try {
        App\Content::validate($event);
        throw new RuntimeException('Invalid speaker photo accepted');
    } catch (App\Problem $expected) {
        if ($expected->problemCode !== 'invalid_content') {
            throw $expected;
        }
    }
}
echo "Speaker content: legacy photos optional, image URLs preserved, invalid values rejected\n";
