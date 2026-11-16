<?php

declare(strict_types=1);

namespace App;

use PDO;

final class Db
{
    public readonly PDO $pdo;
    public function __construct()
    {
        $this->pdo = new PDO(getenv('DATABASE_DSN') ?: 'pgsql:host=127.0.0.1;port=5432;dbname=eventhub', getenv('DATABASE_USER') ?: 'eventhub', getenv('DATABASE_PASSWORD') ?: 'eventhub', [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_EMULATE_PREPARES => false]);
        $this->pdo->exec("SET TIME ZONE 'UTC'; SET statement_timeout = '8s'; SET lock_timeout = '4s'");
        $schema = getenv('TEST_DB_SCHEMA');
        if (getenv('APP_ENV') === 'test' && $schema && preg_match('/^test_[a-f0-9]+$/D', $schema)) {
            $this->pdo->exec('SET search_path TO '.$schema);
        }
    }
    public function run(string $sql, array $params = []): \PDOStatement
    {
        $q = $this->pdo->prepare($sql);
        $q->execute($params);
        return $q;
    }
    public function one(string $sql, array $params = []): ?array
    {
        return $this->run($sql, $params)->fetch(PDO::FETCH_ASSOC) ?: null;
    }
    public function all(string $sql, array $params = []): array
    {
        return $this->run($sql, $params)->fetchAll(PDO::FETCH_ASSOC);
    }
    public function transaction(callable $fn): mixed
    {
        $this->pdo->beginTransaction();
        try {
            $result = $fn();
            $this->pdo->commit();
            return $result;
        } catch (\Throwable $e) {
            if ($this->pdo->inTransaction()) {
                $this->pdo->rollBack();
            } throw $e;
        }
    }
    public static function id(): string
    {
        return bin2hex(random_bytes(16));
    }
    public function job(string $key, string $type, array $payload): void
    {
        $this->run('INSERT INTO outbox (id,job_key,type,payload) VALUES (?,?,?,?::jsonb) ON CONFLICT(job_key) DO NOTHING', [self::id(),$key,$type,json_encode($payload, JSON_THROW_ON_ERROR)]);
    }
}
