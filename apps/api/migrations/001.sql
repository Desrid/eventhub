CREATE TABLE IF NOT EXISTS users (
 id text PRIMARY KEY, email text UNIQUE NOT NULL, name text NOT NULL, password_hash text NOT NULL,
 role text NOT NULL DEFAULT 'participant' CHECK(role IN ('participant','organizer','admin')), created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS sessions (token_hash text PRIMARY KEY,user_id text NOT NULL REFERENCES users(id),expires_at timestamptz NOT NULL);
CREATE INDEX IF NOT EXISTS sessions_expiry ON sessions(expires_at);
CREATE TABLE IF NOT EXISTS events (
 id text PRIMARY KEY,slug text UNIQUE NOT NULL,source_version bigint NOT NULL,content jsonb NOT NULL,
 organizer_email text NOT NULL,capacity integer NOT NULL CHECK(capacity>=0),price integer NOT NULL CHECK(price>=0),
 starts_at timestamptz NOT NULL,registration_opens_at timestamptz NOT NULL,published boolean NOT NULL DEFAULT false,synced_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS events_catalog ON events(starts_at) WHERE published;
CREATE TABLE IF NOT EXISTS orders (
 id text PRIMARY KEY,event_id text NOT NULL REFERENCES events(id),user_id text NOT NULL REFERENCES users(id),
 status text NOT NULL CHECK(status IN ('held','confirmed','expired','canceled','refund_pending','refunded')),
 total integer NOT NULL CHECK(total>=0),locale text NOT NULL CHECK(locale IN ('ru','en')),expires_at timestamptz NOT NULL,
 payment_id text UNIQUE,checkout_url text,created_at timestamptz NOT NULL DEFAULT now(),updated_at timestamptz NOT NULL DEFAULT now(),
 request_key text NOT NULL,request_hash text NOT NULL, UNIQUE(user_id,request_key)
);
CREATE INDEX IF NOT EXISTS orders_expiry ON orders(expires_at) WHERE status='held';
CREATE INDEX IF NOT EXISTS orders_user ON orders(user_id,created_at DESC);
CREATE TABLE IF NOT EXISTS attendees (
 id text PRIMARY KEY,order_id text NOT NULL REFERENCES orders(id),event_id text NOT NULL REFERENCES events(id),
 name text NOT NULL,email text NOT NULL,status text NOT NULL CHECK(status IN ('held','confirmed','expired','canceled'))
);
CREATE UNIQUE INDEX IF NOT EXISTS one_active_seat ON attendees(event_id,lower(email)) WHERE status IN ('held','confirmed');
CREATE INDEX IF NOT EXISTS attendees_event ON attendees(event_id,id);
CREATE TABLE IF NOT EXISTS outbox (
 id text PRIMARY KEY,job_key text UNIQUE NOT NULL,type text NOT NULL,payload jsonb NOT NULL,
 attempts integer NOT NULL DEFAULT 0,available_at timestamptz NOT NULL DEFAULT now(),lease_until timestamptz,
 done_at timestamptz,last_error text,created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS outbox_pending ON outbox(available_at) WHERE done_at IS NULL;
CREATE TABLE IF NOT EXISTS webhook_receipts (id text PRIMARY KEY,received_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS rate_limits (bucket text PRIMARY KEY,count integer NOT NULL,expires_at timestamptz NOT NULL);
CREATE TABLE IF NOT EXISTS schema_migrations (version text PRIMARY KEY,applied_at timestamptz NOT NULL DEFAULT now());
