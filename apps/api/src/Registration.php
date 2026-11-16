<?php

declare(strict_types=1);

namespace App;

final class Registration
{
    public function __construct(private readonly Db $db)
    {
    }
    public function expire(string $eventId): void
    {
        $this->db->run("WITH expired AS (UPDATE orders SET status='expired',updated_at=now() WHERE event_id=? AND status='held' AND expires_at<=clock_timestamp() RETURNING id) UPDATE attendees SET status='expired' WHERE order_id IN (SELECT id FROM expired) AND status='held'", [$eventId]);
    }
    public function create(array $user, array $data, string $key): array
    {
        if (!preg_match('/^[a-zA-Z0-9_-]{8,64}$/D', $key)) {
            throw new Problem('invalid_idempotency_key', 'Передайте Idempotency-Key длиной 8–64 символа.');
        }
        $eventId = $data['eventId'] ?? null;
        $attendees = $data['attendees'] ?? null;
        $locale = ($data['locale'] ?? 'ru') === 'en' ? 'en' : 'ru';
        if (!is_string($eventId) || !is_array($attendees) || count($attendees) < 1 || count($attendees) > 10) {
            throw new Problem('invalid_attendees', 'Укажите от 1 до 10 участников.');
        }
        $normalized = [];
        foreach ($attendees as $a) {
            $email = mb_strtolower(trim((string)($a['email'] ?? '')));
            $name = trim((string)($a['name'] ?? ''));
            if (!filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($email) > 254 || mb_strlen($name) < 2 || mb_strlen($name) > 100) {
                throw new Problem('invalid_attendee', 'Проверьте имя и email каждого участника.');
            }if (isset($normalized[$email])) {
                throw new Problem('duplicate_attendee', 'Участник указан дважды.');
            }$normalized[$email] = ['name' => $name,'email' => $email];
        }
        $hash = hash('sha256', json_encode([$eventId,array_values($normalized),$locale], JSON_THROW_ON_ERROR));
        return $this->db->transaction(function () use ($user, $eventId, $normalized, $locale, $key, $hash) {
            $this->db->run('SELECT pg_advisory_xact_lock(hashtextextended(?,0))', [$user['id'].':'.$key]);
            $old = $this->db->one('SELECT * FROM orders WHERE user_id=? AND request_key=?', [$user['id'],$key]);
            if ($old) {
                if (!hash_equals($old['request_hash'], $hash)) {
                    throw new Problem('idempotency_key_reused', 'Ключ уже использован для другой заявки.', 409);
                }return $this->view($old);
            }
            $e = $this->db->one('SELECT *,clock_timestamp() AS server_now FROM events WHERE id=? FOR UPDATE', [$eventId]);
            if (!$e || !$e['published']) {
                throw new Problem('event_unavailable', 'Событие недоступно для записи.', 409);
            }
            $now = strtotime($e['server_now']);
            if (strtotime($e['starts_at']) <= $now || strtotime($e['registration_opens_at']) > $now) {
                throw new Problem('registration_closed', 'Запись сейчас закрыта.', 409);
            }
            $this->expire($eventId);
            $taken = (int)$this->db->one("SELECT count(*) AS n FROM attendees WHERE event_id=? AND status IN ('held','confirmed')", [$eventId])['n'];
            if ((int)$e['capacity'] - $taken < count($normalized)) {
                throw new Problem('not_enough_seats', 'Для всей группы не хватает мест. Заявка не создана.', 409);
            }
            foreach ($normalized as $a) {
                if ($this->db->one("SELECT id FROM attendees WHERE event_id=? AND lower(email)=? AND status IN ('held','confirmed')", [$eventId,$a['email']])) {
                    throw new Problem('already_registered', 'Один из участников уже записан на событие.', 409);
                }
            }
            $id = Db::id();
            $paid = (int)$e['price'] > 0;
            $total = (int)$e['price'] * count($normalized);
            $status = $paid ? 'held' : 'confirmed';
            $this->db->run("INSERT INTO orders(id,event_id,user_id,status,total,locale,expires_at,request_key,request_hash) VALUES(?,?,?,?,?,?,clock_timestamp()+interval '15 minutes',?,?)", [$id,$eventId,$user['id'],$status,$total,$locale,$key,$hash]);
            foreach ($normalized as $a) {
                $this->db->run('INSERT INTO attendees(id,order_id,event_id,name,email,status) VALUES(?,?,?,?,?,?)', [Db::id(),$id,$eventId,$a['name'],$a['email'],$status]);
            }
            if ($paid) {
                $this->db->job('payment:'.$id, 'payment', ['orderId' => $id,'request' => ['amount' => ['value' => number_format($total / 100, 2, '.', ''),'currency' => 'RUB'],'description' => 'EventHub: '.$id,'metadata' => ['order_id' => $id],'return_url' => (getenv('PUBLIC_WEB_URL') ?: 'http://localhost:3000').'/orders/'.$id.'?lang='.$locale,'notification_url' => getenv('GATEWAY_WEBHOOK_URL') ?: 'http://api:8000/webhooks/gateway']]);
            } else {
                $this->queueConfirmation($id);
            }
            return $this->view($this->db->one('SELECT * FROM orders WHERE id=?', [$id]));
        });
    }
    public function cancel(array $user, string $id): array
    {
        $hint = $this->db->one('SELECT event_id,user_id FROM orders WHERE id=?', [$id]);
        if (!$hint || ($hint['user_id'] !== $user['id'] && $user['role'] !== 'admin')) {
            throw new Problem('not_found', 'Заявка не найдена.', 404);
        }
        return $this->db->transaction(function () use ($id) {
            $hint = $this->db->one('SELECT event_id FROM orders WHERE id=?', [$id]);
            $e = $this->db->one('SELECT *,clock_timestamp() AS server_now FROM events WHERE id=? FOR UPDATE', [$hint['event_id']]);
            $o = $this->db->one('SELECT * FROM orders WHERE id=? FOR UPDATE', [$id]);
            if (in_array($o['status'], ['canceled','refunded','refund_pending','expired'], true)) {
                return $this->view($o);
            }
            if (strtotime($e['starts_at']) <= strtotime($e['server_now'])) {
                throw new Problem('event_started', 'Отмена после начала недоступна.', 409);
            }
            $refund = $o['status'] === 'confirmed' && (int)$o['total'] > 0 && strtotime($e['starts_at']) - strtotime($e['server_now']) >= 86400;
            $this->db->run('UPDATE orders SET status=?,updated_at=now() WHERE id=?', [$refund ? 'refund_pending' : 'canceled',$id]);
            $this->db->run("UPDATE attendees SET status='canceled' WHERE order_id=?", [$id]);
            if ($refund) {
                $this->db->job('refund:'.$id, 'refund', ['orderId' => $id]);
            }
            return $this->view($this->db->one('SELECT * FROM orders WHERE id=?', [$id]));
        });
    }
    public function applyPayment(array $payment): void
    {
        $id = $payment['metadata']['order_id'] ?? '';
        $hint = $this->db->one('SELECT event_id FROM orders WHERE id=?', [$id]);
        if (!$hint) {
            throw new Problem('unknown_order', 'Unknown order', 409);
        }
        $this->db->transaction(function () use ($payment, $id, $hint) {
            $this->db->one('SELECT id FROM events WHERE id=? FOR UPDATE', [$hint['event_id']]);
            $this->expire($hint['event_id']);
            $o = $this->db->one('SELECT *,clock_timestamp() AS server_now FROM orders WHERE id=? FOR UPDATE', [$id]);
            if ($o['payment_id'] !== ($payment['id'] ?? null)) {
                throw new Problem('payment_mismatch', 'Payment ID mismatch', 409);
            }
            if (($payment['amount']['currency'] ?? null) !== 'RUB' || ($payment['amount']['value'] ?? null) !== number_format((int)$o['total'] / 100, 2, '.', '')) {
                throw new Problem('amount_mismatch', 'Payment amount mismatch', 409);
            }
            if (($payment['status'] ?? '') === 'succeeded') {
                if ($o['status'] === 'held' && strtotime($o['expires_at']) > strtotime($o['server_now'])) {
                    $this->db->run("UPDATE orders SET status='confirmed',paid_at=clock_timestamp(),updated_at=now() WHERE id=?", [$id]);
                    $this->db->run("UPDATE attendees SET status='confirmed' WHERE order_id=?", [$id]);
                    $this->queueConfirmation($id);
                } elseif (in_array($o['status'], ['expired','canceled'], true) && $o['paid_at'] === null) {
                    $this->db->run("UPDATE orders SET status='refund_pending',updated_at=now() WHERE id=?", [$id]);
                    $this->db->job('refund:'.$id, 'refund', ['orderId' => $id]);
                }
            } elseif (($payment['status'] ?? '') === 'canceled' && $o['status'] === 'held') {
                $this->db->run("UPDATE orders SET status='canceled',updated_at=now() WHERE id=?", [$id]);
                $this->db->run("UPDATE attendees SET status='canceled' WHERE order_id=?", [$id]);
            }
        });
    }
    private function queueConfirmation(string $orderId): void
    {
        foreach ($this->db->all('SELECT id FROM attendees WHERE order_id=?', [$orderId]) as $a) {
            $this->db->job('confirmation:'.$orderId.':'.$a['id'], 'mail', ['orderId' => $orderId,'attendeeId' => $a['id']]);
        }
    }
    public function view(array $o): array
    {
        $e = $this->db->one('SELECT content FROM events WHERE id=?', [$o['event_id']]);
        $effective = $o['status'] === 'held' && strtotime($o['expires_at']) <= time() ? 'expired' : $o['status'];
        return ['id' => $o['id'],'eventId' => $o['event_id'],'status' => $effective,'total' => (int)$o['total'],'expiresAt' => $o['expires_at'],'createdAt' => $o['created_at'],'checkoutUrl' => $effective === 'held' ? $o['checkout_url'] : null,'event' => json_decode($e['content'], true),'attendees' => $this->db->all('SELECT id,name,email,status FROM attendees WHERE order_id=? ORDER BY id', [$o['id']])];
    }
}
