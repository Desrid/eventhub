<?php

declare(strict_types=1);

namespace App;

final class Content
{
    public static function validate(array $data): array
    {
        foreach (['id','slug','version','title','description','city','cityEn','topic','format','startsAt','timezone','registrationOpensAt','capacity','price','venue','address','cover','speakers','program','organizerEmail','published'] as $key) {
            if (!array_key_exists($key, $data)) {
                throw new Problem('invalid_content', "Missing field: $key");
            }
        }
        foreach (['title','description','venue','address'] as $key) {
            foreach (['ru','en'] as $locale) {
                if (!is_string($data[$key][$locale] ?? null) || trim($data[$key][$locale]) === '') {
                    throw new Problem('invalid_content', "Missing translation: $key.$locale");
                }
            }
        }
        if (!is_string($data['id']) || !preg_match('/^[a-zA-Z0-9_-]{1,64}$/D', $data['id']) || !is_string($data['slug']) || !preg_match('/^[a-z0-9-]{1,100}$/D', $data['slug'])) {
            throw new Problem('invalid_content', 'Invalid event ID or slug');
        }
        foreach (['capacity','price','version'] as $key) {
            if (!is_int($data[$key]) || $data[$key] < 0) {
                throw new Problem('invalid_content', "Invalid integer: $key");
            }
        }
        if (!is_bool($data['published']) || !filter_var($data['organizerEmail'], FILTER_VALIDATE_EMAIL)) {
            throw new Problem('invalid_content', 'Invalid publisher or organizer');
        }
        if (!in_array($data['topic'], ['development','design','product','data'], true) || !in_array($data['format'], ['conference','workshop','meetup'], true) || !in_array($data['cover'], ['orbit','type','grid','wave','blocks','nodes'], true)) {
            throw new Problem('invalid_content', 'Unknown enum value');
        }
        foreach (['startsAt','registrationOpensAt'] as $key) {
            if (!is_string($data[$key]) || !preg_match('/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:Z|[+-]\d\d:\d\d)$/D', $data[$key]) || strtotime($data[$key]) === false) {
                throw new Problem('invalid_content', "Invalid RFC3339 timestamp: $key");
            }
        }
        if (strtotime($data['registrationOpensAt']) >= strtotime($data['startsAt'])) {
            throw new Problem('invalid_content', 'Registration must open before the event');
        }
        if (!in_array($data['timezone'], \DateTimeZone::listIdentifiers(), true)) {
            throw new Problem('invalid_content', 'Invalid IANA time zone');
        }
        if (!is_array($data['speakers']) || !is_array($data['program'])) {
            throw new Problem('invalid_content', 'Speakers and program must be arrays');
        }
        foreach ($data['speakers'] as $s) {
            if (!is_string($s['name'] ?? null) || !is_string($s['initials'] ?? null) || !is_string($s['role']['ru'] ?? null) || !is_string($s['role']['en'] ?? null)) {
                throw new Problem('invalid_content', 'Invalid speaker');
            }
            if (isset($s['photoUrl']) && (!is_string($s['photoUrl']) || strlen($s['photoUrl']) > 2048 || !preg_match('~^(https?://|/[^/])~', $s['photoUrl']))) {
                throw new Problem('invalid_content', 'Invalid speaker photo URL');
            }
        }
        foreach ($data['program'] as $p) {
            if (!preg_match('/^\d\d:\d\d$/D', $p['time'] ?? '') || !is_string($p['title']['ru'] ?? null) || !is_string($p['title']['en'] ?? null)) {
                throw new Problem('invalid_content', 'Invalid program');
            }
        }
        return $data;
    }
    public static function import(Db $db, array $data): bool
    {
        $d = self::validate($data);
        return $db->transaction(function () use ($db, $d) {
            // An absent row also needs serialization for two concurrent first imports.
            $db->run('SELECT pg_advisory_xact_lock(hashtextextended(?,0))', [$d['id']]);
            $old = $db->one('SELECT source_version FROM events WHERE id=? FOR UPDATE', [$d['id']]);
            if ($old && (int)$old['source_version'] >= $d['version']) {
                return false;
            }
            $db->run('INSERT INTO events(id,slug,source_version,content,organizer_email,capacity,price,starts_at,registration_opens_at,published) VALUES(?,?,?,?::jsonb,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET slug=EXCLUDED.slug,source_version=EXCLUDED.source_version,content=EXCLUDED.content,organizer_email=EXCLUDED.organizer_email,capacity=EXCLUDED.capacity,price=EXCLUDED.price,starts_at=EXCLUDED.starts_at,registration_opens_at=EXCLUDED.registration_opens_at,published=EXCLUDED.published,synced_at=now()', [$d['id'],$d['slug'],$d['version'],json_encode($d, JSON_THROW_ON_ERROR),mb_strtolower($d['organizerEmail']),$d['capacity'],$d['price'],$d['startsAt'],$d['registrationOpensAt'],$d['published'] ? 'true' : 'false']);
            return true;
        });
    }
}
