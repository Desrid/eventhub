<?php

declare(strict_types=1);
require dirname(__DIR__).'/vendor/autoload.php';
require __DIR__.'/fixture.php';
use App\{Db,Content,Registration,Problem,ApiController,Worker};
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpClient\HttpClient;

putenv('APP_ENV=test');
$schema = 'test_'.bin2hex(random_bytes(5));
$root = new Db();
$root->pdo->exec('CREATE SCHEMA '.$schema);
putenv('TEST_DB_SCHEMA='.$schema);
$db = new Db();
foreach (glob(dirname(__DIR__).'/migrations/*.sql') as $file) {
    $db->pdo->exec(file_get_contents($file));
}$passed = [];
function check(bool $condition, string $name): void
{
    global $passed;
    if (!$condition) {
        throw new RuntimeException('FAIL: '.$name);
    }$passed[] = $name;
    echo 'PASS: '.$name."\n";
}
function rejects(callable $fn, string $code, string $name): void
{
    try {
        $fn();
    } catch (Problem $e) {
        check($e->problemCode === $code, $name);
        return;
    }throw new RuntimeException('Expected rejection: '.$name);
}
function request(string $path, string $method = 'GET', ?array $body = null, ?string $token = null, array $headers = []): \Symfony\Component\HttpFoundation\Response
{
    $server = ['CONTENT_TYPE' => 'application/json'];
    if ($token) {
        $server['HTTP_AUTHORIZATION'] = 'Bearer '.$token;
    }foreach ($headers as $k => $v) {
        $server['HTTP_'.strtoupper(str_replace('-', '_', $k))] = $v;
    }return (new ApiController())->handle(Request::create($path, $method, [], [], [], $server, $body === null ? null : json_encode($body, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES)));
}
function gateway(string $method, string $path, ?array $data = null): array
{
    $options = ['auth_basic' => ['eventhub-shop','test_secret_change_me'],'timeout' => 5];
    if ($data !== null) {
        $options['json'] = $data;
    }return HttpClient::create()->request($method, (getenv('GATEWAY_INTERNAL_URL') ?: 'http://127.0.0.1:18081').$path, $options)->toArray();
}
try {
    $uid = Db::id();
    $db->run('INSERT INTO users(id,email,name,password_hash,role) VALUES(?,?,?,?,?)', [$uid,'tester@eventhub.test','Tester',password_hash('Test-password-2026', PASSWORD_DEFAULT),'participant']);
    $user = $db->one('SELECT * FROM users WHERE id=?', [$uid]);
    $service = new Registration($db);
    Content::import($db, fixture('free', ['capacity' => 3]));
    $data = ['eventId' => 'free','attendees' => [['name' => 'First Person','email' => 'FIRST@eventhub.test']]];
    $o = $service->create($user, $data, 'free-key-1');
    check($o['status'] === 'confirmed', 'Free registration is confirmed');
    check($service->create($user, $data, 'free-key-1')['id'] === $o['id'], 'Idempotent registration returns same order');
    rejects(fn () => $service->create($user, array_replace($data, ['locale' => 'en']), 'free-key-1'), 'idempotency_key_reused', 'Changed request cannot reuse key');
    rejects(fn () => $service->create($user, $data, 'free-key-2'), 'already_registered', 'Normalized email cannot take two seats');
    $group = ['eventId' => 'free','attendees' => [['name' => 'Two Person','email' => 'two@eventhub.test'],['name' => 'Three Person','email' => 'three@eventhub.test'],['name' => 'Four Person','email' => 'four@eventhub.test']]];
    rejects(fn () => $service->create($user, $group, 'group-key-1'), 'not_enough_seats', 'Group registration rolls back when capacity is insufficient');
    check((int)$db->one("SELECT count(*) AS n FROM attendees WHERE event_id='free'")['n'] === 1, 'Failed group leaves no partial attendees');
    $service->cancel($user, $o['id']);
    $o2 = $service->create($user, $data, 'free-key-3');
    check($o2['status'] === 'confirmed', 'Cancellation frees seat immediately');
    check($service->cancel($user, $o['id'])['status'] === 'canceled', 'Repeated cancellation is safe');
    Content::import($db, fixture('closed', ['registrationOpensAt' => gmdate('Y-m-d\TH:i:s\Z', time() + 3600)]));
    rejects(fn () => $service->create($user, ['eventId' => 'closed','attendees' => $data['attendees']], 'closed-key-1'), 'registration_closed', 'Registration respects opening time');
    check(Content::import($db, fixture('free', ['version' => 2,'capacity' => 0])), 'Newer Bitrix snapshot applies');
    check(!Content::import($db, fixture('free', ['version' => 1,'capacity' => 99])), 'Stale Bitrix snapshot is ignored');
    rejects(fn () => $service->create($user, ['eventId' => 'free','attendees' => [['name' => 'Other Person','email' => 'other@eventhub.test']]], 'capacity-key-1'), 'not_enough_seats', 'Capacity decrease never displaces existing attendees');
    check((int)$db->one("SELECT count(*) AS n FROM attendees WHERE event_id='free' AND status='confirmed'")['n'] === 1, 'Existing booking survives capacity conflict');
    Content::import($db, fixture('unpublished', ['published' => false]));
    rejects(fn () => $service->create($user, ['eventId' => 'unpublished','attendees' => $data['attendees']], 'unpub-key-1'), 'event_unavailable', 'Unpublished event rejects direct API booking');
    $bad = fixture('bad', ['timezone' => 'Not/AZone']);
    rejects(fn () => Content::import($db, $bad), 'invalid_content', 'Invalid time zone is rejected');
    Content::import($db, fixture('race'));
    $processes = [];
    for ($i = 0;$i < 24;$i++) {
        $pipes = [];
        $p = proc_open([PHP_BINARY,__DIR__.'/race-child.php',(string)$i], [1 => ['pipe','w'],2 => ['pipe','w']], $pipes);
        $processes[] = [$p,$pipes];
    }$winners = 0;
    $losers = 0;
    foreach ($processes as [$p,$pipes]) {
        $raw = stream_get_contents($pipes[1]);
        $errors = stream_get_contents($pipes[2]);
        fclose($pipes[1]);
        fclose($pipes[2]);
        $exit = proc_close($p);
        if ($exit !== 0) {
            throw new RuntimeException($errors);
        }$r = json_decode($raw, true, 64, JSON_THROW_ON_ERROR);
        $winners += (int)($r['status'] === 'created');
        $losers += (int)($r['status'] === 'not_enough_seats');
    }check($winners === 1 && $losers === 23, '24 concurrent PHP processes compete for one seat: exactly one wins');
    $login = request('/api/v1/auth/login', 'POST', ['email' => 'tester@eventhub.test','password' => 'Test-password-2026']);
    check($login->getStatusCode() === 200, 'Password login succeeds');
    $token = json_decode($login->getContent(), true)['token'];
    check(request('/api/v1/orders', 'GET', null, $token)->getStatusCode() === 200, 'Authenticated user can list own orders');
    check(request('/api/v1/orders')->getStatusCode() === 401, 'Anonymous access to orders is blocked');
    check(request('/api/v1/organizer/events', 'GET', null, $token)->getStatusCode() === 403, 'Participant cannot access organizer API');
    $other = Db::id();
    $db->run('INSERT INTO users(id,email,name,password_hash,role) VALUES(?,?,?,?,?)', [$other,'other@eventhub.test','Other',password_hash('Test-password-2026', PASSWORD_DEFAULT),'organizer']);
    $otherToken = json_decode(request('/api/v1/auth/login', 'POST', ['email' => 'other@eventhub.test','password' => 'Test-password-2026'])->getContent(), true)['token'];
    check(request('/api/v1/orders/'.$o2['id'], 'GET', null, $otherToken)->getStatusCode() === 404, 'Another user cannot read an order by ID');
    check(request('/api/v1/organizer/events/free/attendees', 'GET', null, $otherToken)->getStatusCode() === 404, 'Organizer cannot access another organizer’s attendees');
    check(ApiController::csvCell(' =SUM(A1)') === "' =SUM(A1)" && ApiController::csvCell('@cmd') === "'@cmd" && ApiController::csvCell('Обычное имя') === 'Обычное имя', 'CSV neutralizes spreadsheet formulas');
    putenv('GATEWAY_SECRET=test_secret_change_me');
    putenv('GATEWAY_SHOP_ID=eventhub-shop');
    putenv('GATEWAY_WEBHOOK_URL=http://127.0.0.1:9/test');
    putenv('MAILER_DSN=smtp://127.0.0.1:1?timeout=1');
    // Keep external-double checks isolated: the harness expects its own gateway on 18081.
    gateway('PUT', '/_admin/chaos', ['latency_max_ms' => 0,'error_rate' => 0,'timeout_rate' => 0,'webhook_late_rate' => 0,'webhook_duplicate_rate' => 0]);
    Content::import($db, fixture('paid', ['capacity' => 2,'price' => 150000]));
    $paid = $service->create($user, ['eventId' => 'paid','attendees' => $data['attendees']], 'paid-key-1');
    check($paid['status'] === 'held', 'Paid booking creates a hold');
    // Drain unrelated email jobs; failed SMTP must not block reservation or payment work.
    $worker = new Worker($db);
    for ($i = 0;$i < 10;$i++) {
        if (!$worker->tick()) {
            break;
        }
    }$row = $db->one('SELECT * FROM orders WHERE id=?', [$paid['id']]);
    check($row['payment_id'] !== null && $row['checkout_url'] !== null, 'Worker creates a payment using the original gateway double');
    check((int)$db->one("SELECT count(*) AS n FROM outbox WHERE type='mail' AND done_at IS NULL AND attempts>0")['n'] > 0, 'SMTP outage leaves retryable jobs without blocking booking');
    $payment = gateway('POST', '/v1/test/payments/'.$row['payment_id'].'/succeed', []);
    $payment = gateway('GET', '/v1/payments/'.$row['payment_id']);
    $webhook = ['id' => Db::id(),'type' => 'notification','event' => 'payment.succeeded','object' => $payment];
    $raw = json_encode($webhook, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    $headers = ['X-Gateway-Event-Id' => $webhook['id'],'X-Gateway-Signature' => 'sha256='.hash_hmac('sha256', $raw, 'test_secret_change_me')];
    check(request('/webhooks/gateway', 'POST', $webhook, null, $headers)->getStatusCode() === 200, 'Signed gateway webhook confirms payment');
    check(request('/webhooks/gateway', 'POST', $webhook, null, $headers)->getStatusCode() === 200, 'Duplicate webhook is acknowledged');
    check($db->one('SELECT status FROM orders WHERE id=?', [$paid['id']])['status'] === 'confirmed', 'Paid registration reaches confirmed status');
    check((int)$db->one("SELECT count(*) AS n FROM outbox WHERE job_key LIKE ?", ['confirmation:'.$paid['id'].':%'])['n'] === 1, 'Duplicate webhook queues only one confirmation');
    check(request('/webhooks/gateway', 'POST', $webhook, null, ['X-Gateway-Event-Id' => $webhook['id'],'X-Gateway-Signature' => 'sha256=invalid'])->getStatusCode() === 401, 'Forged webhook signature is rejected');
    check($service->cancel($user, $paid['id'])['status'] === 'refund_pending', 'Cancellation over 24 hours queues a refund');
    for ($i = 0;$i < 10;$i++) {
        if (!$worker->tick()) {
            break;
        }
    }check($db->one('SELECT status FROM orders WHERE id=?', [$paid['id']])['status'] === 'refunded', 'Worker performs refund with original gateway double');
    Content::import($db, fixture('late', ['capacity' => 1,'price' => 99000]));
    $late = $service->create($user, ['eventId' => 'late','attendees' => $data['attendees']], 'late-key-1');
    for ($i = 0;$i < 10;$i++) {
        if (!$worker->tick()) {
            break;
        }
    }$row = $db->one('SELECT * FROM orders WHERE id=?', [$late['id']]);
    $db->run("UPDATE orders SET expires_at=now()-interval '1 second' WHERE id=?", [$late['id']]);
    $new = $service->create($user, ['eventId' => 'late','attendees' => [['name' => 'Next Person','email' => 'next@eventhub.test']]], 'late-key-2');
    gateway('POST', '/v1/test/payments/'.$row['payment_id'].'/succeed', []);
    $service->applyPayment(gateway('GET', '/v1/payments/'.$row['payment_id']));
    check($db->one('SELECT status FROM orders WHERE id=?', [$late['id']])['status'] === 'refund_pending', 'Late payment after expiry queues refund');
    check($db->one('SELECT status FROM orders WHERE id=?', [$new['id']])['status'] === 'held', 'Late payment never takes a seat from the new attendee');
    check((int)$db->one("SELECT count(*) AS n FROM attendees WHERE event_id='late' AND status IN ('held','confirmed')")['n'] === 1, 'Late payment preserves capacity invariant');
    // Confirmed cancellations inside 24 hours must stay non-refundable even after a new webhook ID.
    Content::import($db, fixture('nonref', ['price' => 10000]));
    $nonref = $service->create($user, ['eventId' => 'nonref','attendees' => $data['attendees']], 'nonref-key-1');
    for ($i = 0;$i < 20;$i++) {
        if (!$worker->tick()) {
            break;
        }
    }$nr = $db->one('SELECT * FROM orders WHERE id=?', [$nonref['id']]);
    gateway('POST', '/v1/test/payments/'.$nr['payment_id'].'/succeed', []);
    $np = gateway('GET', '/v1/payments/'.$nr['payment_id']);
    $service->applyPayment($np);
    $db->run("UPDATE events SET starts_at=now()+interval '23 hours' WHERE id='nonref'");
    check($service->cancel($user, $nonref['id'])['status'] === 'canceled', 'Cancellation inside 24 hours does not refund');
    $service->applyPayment($np);
    check($db->one('SELECT status FROM orders WHERE id=?', [$nonref['id']])['status'] === 'canceled', 'Repeated success after non-refundable cancellation never issues refund');
    // Ambiguous timeout: the gateway commits, the worker loses the response, a retry reuses its key.
    Content::import($db, fixture('ambiguous', ['price' => 10000]));
    $amb = $service->create($user, ['eventId' => 'ambiguous','attendees' => $data['attendees']], 'ambig-key-1');
    $db->run("UPDATE outbox SET available_at=now()+interval '1 hour' WHERE done_at IS NULL AND job_key<>?", ['payment:'.$amb['id']]);
    gateway('PUT', '/_admin/chaos', ['timeout_rate' => 1,'timeout_commit_rate' => 1,'hang_seconds' => 1]);
    $worker->tick();
    check($db->one('SELECT payment_id FROM orders WHERE id=?', [$amb['id']])['payment_id'] === null, 'Timeout leaves payment operation pending for recovery');
    gateway('PUT', '/_admin/chaos', ['timeout_rate' => 0]);
    $db->run('UPDATE outbox SET available_at=now() WHERE job_key=?', ['payment:'.$amb['id']]);
    (new Worker(new Db()))->tick();
    $ar = $db->one('SELECT * FROM orders WHERE id=?', [$amb['id']]);
    $state = gateway('GET', '/_admin/state');
    $matching = array_filter($state['payments'] ?? [], fn ($p) => ($p['metadata']['order_id'] ?? null) === $amb['id']);
    check($ar['payment_id'] !== null && count($matching) === 1, 'Worker restart recovers committed timeout without a second payment');
    // A cursor export must handle 15,000 attendees without fetching the whole table into memory.
    Content::import($db, fixture('export', ['capacity' => 15000]));
    $export = $service->create($user, ['eventId' => 'export','attendees' => [['name' => '=SUM(A1)','email' => 'export0@eventhub.test']]], 'export-key-1');
    $db->run("INSERT INTO attendees(id,order_id,event_id,name,email,status) SELECT md5('export'||n),?,'export','Person '||n,'export'||n||'@eventhub.test','confirmed' FROM generate_series(1,14999) n", [$export['id']]);
    $owner = Db::id();
    $db->run('INSERT INTO users(id,email,name,password_hash,role) VALUES(?,?,?,?,?)', [$owner,'organizer@eventhub.test','Organizer',password_hash('Test-password-2026', PASSWORD_DEFAULT),'organizer']);
    $ownerToken = json_decode(request('/api/v1/auth/login', 'POST', ['email' => 'organizer@eventhub.test','password' => 'Test-password-2026'])->getContent(), true)['token'];
    $csv = request('/api/v1/organizer/events/export/attendees.csv', 'GET', null, $ownerToken);
    $lines = 0;
    $formulaSafe = false;
    memory_reset_peak_usage();
    $baseline = memory_get_usage(true);
    ob_start(function ($chunk) use (&$lines,&$formulaSafe) {
        $lines += substr_count($chunk,"\n");
        if (str_contains($chunk,"'=SUM(A1)")) {
            $formulaSafe = true;
        }return '';
    },8192);
    $csv->sendContent();
    ob_end_flush();
    $csvPeak = memory_get_peak_usage(true) - $baseline;
    check($csv->getStatusCode() === 200 && $lines === 15001,'Streamed CSV exports exactly 15,000 attendees and a header');
    check($formulaSafe,'CSV formula protection applies to actual exported data');
    check($csvPeak < 10 * 1024 * 1024,'CSV additional peak memory stays below 10 MiB');
    $summary = ['passed' => count($passed),'checks' => $passed,'race' => ['processes' => 24,'winners' => $winners,'rejected' => $losers],'csv' => ['attendees' => 15000,'additionalPeakBytes' => $csvPeak],'php' => PHP_VERSION,'postgres' => $db->pdo->getAttribute(PDO::ATTR_SERVER_VERSION),'peakMemoryBytes' => memory_get_peak_usage(true)];
    echo json_encode($summary,JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE)."\n";
} finally {
    $root->pdo->exec('DROP SCHEMA '.$schema.' CASCADE');
}
