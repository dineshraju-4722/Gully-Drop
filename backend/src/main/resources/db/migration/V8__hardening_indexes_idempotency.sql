-- GullyDrop Schema Migration V8: Optimistic Locking, Performance Indexes & Idempotency Records

ALTER TABLE orders
    ADD COLUMN IF NOT EXISTS version BIGINT NOT NULL DEFAULT 0;

CREATE TABLE idempotency_records (
    idempotency_key VARCHAR(120) PRIMARY KEY,
    user_id BIGINT NOT NULL,
    endpoint VARCHAR(150) NOT NULL,
    response_status INT NOT NULL,
    response_body TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_idempotency_created_at ON idempotency_records(created_at);

CREATE INDEX IF NOT EXISTS idx_orders_buyer_created ON orders(buyer_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_seller_status ON orders(seller_id, status);
CREATE INDEX IF NOT EXISTS idx_orders_commuter_status ON orders(commuter_id, status);
CREATE INDEX IF NOT EXISTS idx_orders_status_created ON orders(status, created_at);
CREATE INDEX IF NOT EXISTS idx_products_seller_available ON products(seller_id, is_available);
CREATE INDEX IF NOT EXISTS idx_wallet_ledger_wallet_created ON wallet_ledger(wallet_id, created_at DESC);
