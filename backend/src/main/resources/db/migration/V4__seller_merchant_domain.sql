-- GullyDrop Schema Migration V4: Seller Storefronts, Inventory Thresholds & Preparation Tracking

CREATE TABLE seller_stores (
    id BIGSERIAL PRIMARY KEY,
    seller_id BIGINT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    store_name VARCHAR(150) NOT NULL,
    tagline VARCHAR(200),
    description TEXT,
    primary_category VARCHAR(80),
    logo_url VARCHAR(500),
    banner_url VARCHAR(500),
    address_line VARCHAR(255) NOT NULL,
    latitude DOUBLE PRECISION NOT NULL,
    longitude DOUBLE PRECISION NOT NULL,
    opening_hours VARCHAR(120) NOT NULL DEFAULT '09:00 - 21:00',
    is_open BOOLEAN NOT NULL DEFAULT TRUE,
    on_holiday BOOLEAN NOT NULL DEFAULT FALSE,
    holiday_note VARCHAR(255),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_seller_stores_seller_id ON seller_stores(seller_id);

ALTER TABLE products
    ADD COLUMN IF NOT EXISTS low_stock_threshold INT NOT NULL DEFAULT 5;

ALTER TABLE products
    ADD CONSTRAINT chk_products_low_stock_threshold CHECK (low_stock_threshold >= 0);

ALTER TABLE orders
    ADD COLUMN IF NOT EXISTS seller_prep_confirmed BOOLEAN NOT NULL DEFAULT FALSE;
