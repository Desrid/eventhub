<?php

declare(strict_types=1);

namespace App;

use Symfony\Component\HttpFoundation\{Request,Response,JsonResponse,StreamedResponse};

final class ApiController
{
    private Db $db;
    public function handle(Request $request): Response
    {
        $requestId = Db::id();
        $start = microtime(true);
        try {
            if ($request->getPathInfo() === '/health/live') {
                $response = new JsonResponse(['status' => 'ok']);
            } else {
                $this->db = new Db();
                $response = $this->route($request);
            }
        } catch (Problem $e) {
            $response = new JsonResponse(['code' => $e->problemCode,'message' => Messages::translate($e->problemCode, $e->getMessage(), $request->headers->get('Accept-Language', 'ru')),'requestId' => $requestId], $e->status);
        } catch (\JsonException $e) {
            $response = new JsonResponse(['code' => 'invalid_json','message' => 'Некорректный JSON.','requestId' => $requestId], 400);
        } catch (\Throwable $e) {
            error_log(json_encode(['level' => 'error','requestId' => $requestId,'exception' => get_class($e),'sqlState' => $e instanceof \PDOException ? $e->getCode() : null]));
            $response = new JsonResponse(['code' => 'service_unavailable','message' => 'Сервис временно недоступен. Повторите попытку.','requestId' => $requestId], 503);
        }
        $response->headers->set('X-Request-ID', $requestId);
        $response->headers->set('Cache-Control', 'no-store');
        $response->headers->set('X-Content-Type-Options', 'nosniff');
        error_log(json_encode(['level' => 'info','requestId' => $requestId,'method' => $request->getMethod(),'route' => preg_replace('/[a-f0-9]{32}/', ':id', $request->getPathInfo()),'status' => $response->getStatusCode(),'durationMs' => round((microtime(true) - $start) * 1000)]));
        return $response;
    }
    private function json(Request $r): array
    {
        if (strlen($r->getContent()) > 262144) {
            throw new Problem('body_too_large', 'Request body too large', 413);
        }$d = json_decode($r->getContent(), true, 64, JSON_THROW_ON_ERROR);
        if (!is_array($d)) {
            throw new Problem('invalid_json', 'Expected JSON object');
        }return $d;
    }
    private function limit(string $bucket, int $limit): void
    {
        $key = hash('sha256', $bucket.':'.intdiv(time(), 60));
        $row = $this->db->one("INSERT INTO rate_limits(bucket,count,expires_at) VALUES(?,1,now()+interval '2 minutes') ON CONFLICT(bucket) DO UPDATE SET count=rate_limits.count+1 RETURNING count", [$key]);
        if ((int)$row['count'] > $limit) {
            throw new Problem('rate_limited', 'Слишком много запросов. Повторите через минуту.', 429);
        }
    }
    private function user(Request $r): array
    {
        $auth = $r->headers->get('Authorization', '');
        if (!preg_match('/^Bearer ([a-f0-9]{64})$/D', $auth, $m)) {
            throw new Problem('authentication_required', 'Войдите в аккаунт.', 401);
        }
        $u = $this->db->one('SELECT u.id,u.email,u.name,u.role FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at>now()', [hash('sha256', $m[1])]);
        if (!$u) {
            throw new Problem('authentication_required', 'Войдите в аккаунт.', 401);
        }return $u;
    }
    private function session(array $user): JsonResponse
    {
        $token = bin2hex(random_bytes(32));
        $this->db->run("INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(?,?,now()+interval '7 days')", [hash('sha256', $token),$user['id']]);
        unset($user['password_hash']);
        return new JsonResponse(['token' => $token,'user' => array_intersect_key($user, array_flip(['id','email','name','role']))]);
    }
    private function eventAccess(array $user, string $id): array
    {
        if (!in_array($user['role'], ['organizer','admin'], true)) {
            throw new Problem('forbidden', 'Недостаточно прав.', 403);
        }
        $event = $this->db->one('SELECT * FROM events WHERE id=?', [$id]);
        if (!$event || ($user['role'] !== 'admin' && $event['organizer_email'] !== $user['email'])) {
            throw new Problem('not_found', 'Событие не найдено.', 404);
        }return $event;
    }
    private function route(Request $r): Response
    {
        $path = $r->getPathInfo();
        $method = $r->getMethod();
        if ($path === '/health/live') {
            return new JsonResponse(['status' => 'ok']);
        }
        if ($path === '/health/ready') {
            $this->db->run('SELECT 1 FROM schema_migrations LIMIT 1');
            return new JsonResponse(['status' => 'ready']);
        }
        if ($method === 'GET' && $path === '/api/v1/events') {
            $rows = $this->db->all("SELECT e.content,e.capacity,GREATEST(0,e.capacity-(SELECT count(*) FROM attendees a JOIN orders o ON a.order_id=o.id WHERE a.event_id=e.id AND (a.status='confirmed' OR (a.status='held' AND o.expires_at>clock_timestamp())))) AS available FROM events e WHERE published AND starts_at>now() ORDER BY starts_at LIMIT 500");
            return new JsonResponse(['items' => array_map(fn ($e) => array_merge(json_decode($e['content'], true), ['available' => (int)$e['available']]), $rows)]);
        }
        if ($method === 'POST' && $path === '/internal/content') {
            $secret = getenv('CONTENT_SYNC_SECRET');
            if (!$secret || !hash_equals($secret, $r->headers->get('X-Content-Secret', ''))) {
                throw new Problem('unauthorized', 'Invalid content secret', 401);
            }
            $changed = Content::import($this->db, $this->json($r));
            return new JsonResponse(['changed' => $changed]);
        }
        if ($method === 'POST' && in_array($path, ['/api/v1/auth/login','/api/v1/auth/register'], true)) {
            $ip = $r->getClientIp() ?: 'unknown';
            $proxySecret = getenv('BFF_SECRET');
            if ($proxySecret && hash_equals($proxySecret, $r->headers->get('X-BFF-Secret', ''))) {
                $ip = $r->headers->get('X-Client-IP', $ip);
            }
            $this->limit('auth:'.$ip, 30);
            $d = $this->json($r);
            $email = mb_strtolower(trim((string)($d['email'] ?? '')));
            $password = (string)($d['password'] ?? '');
            if (!filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($email) > 254 || strlen($password) < 10 || strlen($password) > 128) {
                throw new Problem('invalid_credentials', 'Укажите email и пароль от 10 до 128 символов.');
            }
            if ($path === '/api/v1/auth/register') {
                $name = trim((string)($d['name'] ?? ''));
                if (mb_strlen($name) < 2 || mb_strlen($name) > 100) {
                    throw new Problem('invalid_name', 'Укажите имя от 2 до 100 символов.');
                }
                if ($this->db->one('SELECT id FROM users WHERE email=?', [$email])) {
                    throw new Problem('email_registered', 'Этот email уже зарегистрирован.', 409);
                }
                $id = Db::id();
                try {
                    $this->db->run('INSERT INTO users(id,email,name,password_hash) VALUES(?,?,?,?)', [$id,$email,$name,password_hash($password, PASSWORD_DEFAULT)]);
                } catch (\PDOException $e) {
                    if ($e->getCode() === '23505') {
                        throw new Problem('email_registered', 'Этот email уже зарегистрирован.', 409);
                    }throw $e;
                }
                return $this->session($this->db->one('SELECT * FROM users WHERE id=?', [$id]));
            }
            $u = $this->db->one('SELECT * FROM users WHERE email=?', [$email]);
            $valid = password_verify($password, $u['password_hash'] ?? '$2y$10$0qh7AMgVI3dRpJSeUBes1O1YHT1pmSIQAhN4AXZpFH6ksPZPBa5C2');
            if (!$u || !$valid) {
                throw new Problem('invalid_credentials', 'Email или пароль не подходят.', 401);
            }return $this->session($u);
        }
        if ($path === '/api/v1/auth/me' && $method === 'GET') {
            return new JsonResponse(['user' => $this->user($r)]);
        }
        if ($path === '/api/v1/auth/logout' && $method === 'POST') {
            $this->user($r);
            $token = substr($r->headers->get('Authorization', ''), 7);
            $this->db->run('DELETE FROM sessions WHERE token_hash=?', [hash('sha256', $token)]);
            return new JsonResponse(['ok' => true]);
        }
        if ($path === '/api/v1/registrations' && $method === 'POST') {
            $u = $this->user($r);
            $this->limit('registration:'.$u['id'], 10);
            return new JsonResponse((new Registration($this->db))->create($u, $this->json($r), $r->headers->get('Idempotency-Key', '')), 201);
        }
        if ($path === '/api/v1/orders' && $method === 'GET') {
            $u = $this->user($r);
            $rows = $this->db->all('SELECT * FROM orders WHERE user_id=? ORDER BY created_at DESC LIMIT 100', [$u['id']]);
            $service = new Registration($this->db);
            return new JsonResponse(['items' => array_map($service->view(...), $rows)]);
        }
        if (preg_match('#^/api/v1/orders/([a-f0-9]{32})(/cancel)?$#D', $path, $m)) {
            $u = $this->user($r);
            if (isset($m[2]) && $method === 'POST') {
                return new JsonResponse((new Registration($this->db))->cancel($u, $m[1]));
            }
            if ($method === 'GET') {
                $o = $this->db->one('SELECT * FROM orders WHERE id=?', [$m[1]]);
                if (!$o || ($o['user_id'] !== $u['id'] && $u['role'] !== 'admin')) {
                    throw new Problem('not_found', 'Заявка не найдена.', 404);
                }return new JsonResponse((new Registration($this->db))->view($o));
            }
        }
        if ($path === '/webhooks/gateway' && $method === 'POST') {
            $secret = getenv('GATEWAY_SECRET');
            $expected = 'sha256='.hash_hmac('sha256', $r->getContent(), $secret ?: '');
            if (!$secret || !hash_equals($expected, $r->headers->get('X-Gateway-Signature', ''))) {
                throw new Problem('invalid_signature', 'Invalid signature', 401);
            }
            $data = $this->json($r);
            $id = $data['id'] ?? '';
            if (!is_string($id) || strlen($id) > 100 || $id === '' || $r->headers->get('X-Gateway-Event-Id') !== $id) {
                throw new Problem('invalid_event', 'Invalid event ID');
            }
            if ($this->db->one('SELECT id FROM webhook_receipts WHERE id=?', [$id])) {
                return new JsonResponse(['received' => true]);
            }
            if (in_array($data['event'] ?? '', ['payment.succeeded','payment.canceled'], true)) {
                (new Registration($this->db))->applyPayment($data['object'] ?? []);
            } elseif (($data['event'] ?? '') !== 'refund.succeeded') {
                throw new Problem('unknown_event', 'Unknown webhook type');
            }
            $this->db->run('INSERT INTO webhook_receipts(id) VALUES(?) ON CONFLICT DO NOTHING', [$id]);
            return new JsonResponse(['received' => true]);
        }
        if ($path === '/api/v1/organizer/events' && $method === 'GET') {
            $u = $this->user($r);
            if (!in_array($u['role'], ['admin','organizer'], true)) {
                throw new Problem('forbidden', 'Недостаточно прав.', 403);
            }
            $rows = $this->db->all("SELECT e.*,(SELECT count(*) FROM attendees a JOIN orders o ON o.id=a.order_id WHERE a.event_id=e.id AND (a.status='confirmed' OR (a.status='held' AND o.expires_at>now())) ) AS occupied FROM events e ".($u['role'] === 'admin' ? '' : 'WHERE organizer_email=? ').'ORDER BY starts_at', $u['role'] === 'admin' ? [] : [$u['email']]);
            return new JsonResponse(['items' => array_map(fn ($e) => ['id' => $e['id'],'content' => json_decode($e['content'], true),'occupied' => (int)$e['occupied'],'capacity' => (int)$e['capacity'],'capacityConflict' => (int)$e['occupied'] > (int)$e['capacity']], $rows)]);
        }
        if (preg_match('#^/api/v1/organizer/events/([a-zA-Z0-9_-]+)/attendees(\.csv)?$#D', $path, $m) && $method === 'GET') {
            $u = $this->user($r);
            $this->eventAccess($u, $m[1]);
            $q = trim($r->query->getString('q'));
            $params = [$m[1],'%'.$q.'%','%'.$q.'%'];
            $where = "a.event_id=? AND (a.name ILIKE ? OR a.email ILIKE ?)";
            if (isset($m[2])) {
                $db = $this->db;
                $eventId = $m[1];
                return new StreamedResponse(static function () use ($db, $params, $where) {
                    $out = fopen('php://output', 'wb');
                    fwrite($out, "\xEF\xBB\xBF");
                    fputcsv($out, ['Имя','Email','Запись','Заказ'], ',', '"', '');
                    $db->transaction(function () use ($db, $params, $where, $out) {
                        $stmt = $db->pdo->prepare("DECLARE export_cursor NO SCROLL CURSOR FOR SELECT a.name,a.email,a.status,a.order_id FROM attendees a WHERE $where ORDER BY a.id");
                        $stmt->execute($params);
                        while ($rows = $db->all('FETCH FORWARD 500 FROM export_cursor')) {
                            foreach ($rows as $row) {
                                fputcsv($out, array_map(self::csvCell(...), array_values($row)), ',', '"', '');
                            }
                        } $db->run('CLOSE export_cursor');
                    });
                    fclose($out);
                }, 200, ['Content-Type' => 'text/csv; charset=utf-8','Content-Disposition' => 'attachment; filename="attendees-'.$eventId.'.csv"']);
            }
            $page = max(1, min(100000, $r->query->getInt('page', 1)));
            $total = (int)$this->db->one("SELECT count(*) AS n FROM attendees a WHERE $where", $params)['n'];
            $rows = $this->db->all("SELECT a.id,a.name,a.email,a.status,a.order_id FROM attendees a WHERE $where ORDER BY a.id LIMIT 50 OFFSET ".(($page - 1) * 50), $params);
            return new JsonResponse(['items' => $rows,'page' => $page,'pageSize' => 50,'total' => $total]);
        }
        if ($path === '/api/v1/staff/operations' && $method === 'GET') {
            $u = $this->user($r);
            if ($u['role'] !== 'admin' || getenv('FEATURE_OPERATIONS') !== '1') {
                throw new Problem('not_found', 'Страница не найдена.', 404);
            }
            return new JsonResponse(['queue' => $this->db->one("SELECT count(*) FILTER (WHERE done_at IS NULL) AS pending,count(*) FILTER (WHERE done_at IS NULL AND attempts>=5) AS attention FROM outbox"),'payments' => $this->db->all("SELECT id,status,updated_at FROM orders WHERE status IN ('held','refund_pending') ORDER BY updated_at LIMIT 100")]);
        }
        throw new Problem('not_found', 'Страница не найдена.', 404);
    }
    public static function csvCell(mixed $value): string
    {
        $s = (string)$value;
        return preg_match('/^[\s\x00-\x1f]*[=+@-]/u', $s) ? "'".$s : $s;
    }
}
