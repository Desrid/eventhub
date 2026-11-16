-- Preserve whether money was already accepted before a non-refundable cancellation.
-- Otherwise a delayed duplicate payment notification could incorrectly trigger a refund.
ALTER TABLE orders ADD COLUMN IF NOT EXISTS paid_at timestamptz;
