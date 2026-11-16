<?php

declare(strict_types=1);

namespace App;

use Symfony\Component\HttpClient\HttpClient;
use Symfony\Component\Mailer\{Mailer,Transport};
use Symfony\Component\Mime\Email;

final class Worker
{
    public function __construct(private readonly Db $db)
    {
    }
    private function gateway(string $method, string $path, ?array $body = null, ?string $key = null): array
    {
        $options = ['auth_basic' => [getenv('GATEWAY_SHOP_ID') ?: 'eventhub-shop',getenv('GATEWAY_SECRET') ?: ''],'timeout' => 12,'max_duration' => 15];
        if ($body !== null) {
            $options['json'] = $body;
        }if ($key) {
            $options['headers'] = ['Idempotency-Key' => $key];
        }
        return HttpClient::create()->request($method, (getenv('GATEWAY_INTERNAL_URL') ?: 'http://gateway:8080').$path, $options)->toArray();
    }
    public function tick(): bool
    {
        $job = $this->db->transaction(fn () => $this->db->one("UPDATE outbox SET lease_until=now()+interval '120 seconds',attempts=attempts+1 WHERE id=(SELECT id FROM outbox WHERE done_at IS NULL AND available_at<=now() AND (lease_until IS NULL OR lease_until<now()) ORDER BY available_at,created_at FOR UPDATE SKIP LOCKED LIMIT 1) RETURNING *"));
        if (!$job) {
            return false;
        }
        try {
            $p = json_decode($job['payload'], true, 64, JSON_THROW_ON_ERROR);
            $o = $this->db->one('SELECT * FROM orders WHERE id=?', [$p['orderId']]);
            if (!$o) {
                throw new \RuntimeException('Order is missing');
            }
            if ($job['type'] === 'payment') {
                // Repeating the exact persisted request resolves a commit followed by a timeout.
                $payment = $this->gateway('POST', '/v1/payments', $p['request'], 'payment:'.$o['id']);
                $this->db->run('UPDATE orders SET payment_id=?,checkout_url=?,updated_at=now() WHERE id=? AND (payment_id IS NULL OR payment_id=?)', [$payment['id'],$payment['confirmation']['confirmation_url'] ?? null,$o['id'],$payment['id']]);
                if ($payment['status'] !== 'pending') {
                    (new Registration($this->db))->applyPayment($payment);
                }
            } elseif ($job['type'] === 'refund') {
                if (!$o['payment_id']) {
                    throw new \RuntimeException('Payment is not available yet');
                }
                $this->gateway('POST', '/v1/refunds', ['payment_id' => $o['payment_id'],'amount' => ['value' => number_format((int)$o['total'] / 100, 2, '.', ''),'currency' => 'RUB'],'description' => 'EventHub cancellation'], 'refund:'.$o['id']);
                $this->db->run("UPDATE orders SET status='refunded',updated_at=now() WHERE id=? AND status='refund_pending'", [$o['id']]);
            } elseif ($job['type'] === 'reconcile') {
                if ($o['payment_id'] && in_array($o['status'], ['held','expired','canceled'], true)) {
                    (new Registration($this->db))->applyPayment($this->gateway('GET', '/v1/payments/'.$o['payment_id']));
                }
            } elseif ($job['type'] === 'mail') {
                if ($o['status'] === 'confirmed') {
                    $event = json_decode($this->db->one('SELECT content FROM events WHERE id=?', [$o['event_id']])['content'], true);
                    $locale = $o['locale'];
                    $attendees = $this->db->all('SELECT name,email FROM attendees WHERE order_id=? AND id=?', [$o['id'],$p['attendeeId']]);
                    $transport = Transport::fromDsn(getenv('MAILER_DSN') ?: 'smtp://smtp:1025');
                    if ($transport instanceof \Symfony\Component\Mailer\Transport\Smtp\SmtpTransport) {
                        $transport->getStream()->setTimeout(10);
                    }$mailer = new Mailer($transport);
                    foreach ($attendees as $a) {
                        $subject = $locale === 'en' ? 'You’re booked: ' : 'Вы записаны: ';
                        $text = $locale === 'en' ? "Your registration is confirmed. Event time: " : "Ваша запись подтверждена. Время события: ";
                        $dt = (new \DateTimeImmutable($event['startsAt']))->setTimezone(new \DateTimeZone($event['timezone']));
                        $mailer->send((new Email())->from('tickets@eventhub.test')->to($a['email'])->subject($subject.$event['title'][$locale])->text($a['name']."\n\n".$text.$dt->format('d.m.Y H:i P')."\n".$event['venue'][$locale]."\n".(getenv('PUBLIC_WEB_URL') ?: 'http://localhost:3000').'/orders/'.$o['id']));
                    }
                }
            } else {
                throw new \RuntimeException('Unknown job type');
            }
            $this->db->run('UPDATE outbox SET done_at=now(),lease_until=NULL,last_error=NULL WHERE id=?', [$job['id']]);
            error_log(json_encode(['level' => 'info','jobId' => $job['id'],'orderId' => $o['id'],'type' => $job['type'],'result' => 'done']));
        } catch (\Throwable $e) {
            $delay = min(300, 2 ** min((int)$job['attempts'], 8));
            $this->db->run("UPDATE outbox SET lease_until=NULL,available_at=now()+(? * interval '1 second'),last_error=? WHERE id=? AND done_at IS NULL", [$delay,get_class($e),$job['id']]);
            error_log(json_encode(['level' => 'warning','jobId' => $job['id'],'type' => $job['type'],'attempt' => (int)$job['attempts'],'error' => get_class($e)]));
        }
        return true;
    }
    public function reconcile(): void
    {
        foreach ($this->db->all("SELECT DISTINCT event_id FROM orders WHERE status='held' AND expires_at<=now()") as $row) {
            $this->db->transaction(function () use ($row) {
                $this->db->one('SELECT id FROM events WHERE id=? FOR UPDATE', [$row['event_id']]);
                (new Registration($this->db))->expire($row['event_id']);
            });
        }
        foreach ($this->db->all("SELECT id FROM orders WHERE payment_id IS NOT NULL AND status IN ('held','expired','canceled') AND created_at>now()-interval '2 days' LIMIT 500") as $o) {
            $this->db->job('reconcile:'.$o['id'].':'.intdiv(time(), 60), 'reconcile', ['orderId' => $o['id']]);
        }
        $this->db->run('DELETE FROM rate_limits WHERE expires_at<now()');
        $this->db->run('DELETE FROM sessions WHERE expires_at<now()');
        $url = getenv('BITRIX_EXPORT_URL');
        if ($url) {
            $data = HttpClient::create()->request('GET', $url, ['headers' => ['X-Content-Secret' => getenv('CONTENT_SYNC_SECRET') ?: ''],'timeout' => 10,'max_duration' => 15])->toArray();
            foreach ($data['items'] ?? [] as $item) {
                Content::import($this->db, $item);
            }
        }
    }
}
