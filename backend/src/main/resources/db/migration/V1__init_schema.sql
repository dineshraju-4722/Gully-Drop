-- GullyDrop Schema Migration V1: Core Domain & PostGIS

-- 1. Enable PostGIS Extension
CREATE EXTENSION IF NOT EXISTS postgis;

-- 2. Users Table
CREATE TABLE users (
    id BIGSERIAL PRIMARY KEY,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    phone VARCHAR(20) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    roles VARCHAR(100) NOT NULL DEFAULT 'BUYER',
    kyc_status VARCHAR(20) NOT NULL DEFAULT 'UNVERIFIED',
    kyc_doc_url VARCHAR(255),
    trust_score INT NOT NULL DEFAULT 50,
    completed_trips_count INT NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_kyc_status CHECK (kyc_status IN ('UNVERIFIED', 'PENDING', 'VERIFIED'))
);

CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_kyc_status ON users(kyc_status);

-- 3. Wallets Table
CREATE TABLE wallets (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    available_balance NUMERIC(12, 2) NOT NULL DEFAULT 1000.00,
    locked_escrow_balance NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    version BIGINT NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_available_balance_non_negative CHECK (available_balance >= 0),
    CONSTRAINT chk_locked_escrow_balance_non_negative CHECK (locked_escrow_balance >= 0)
);

CREATE INDEX idx_wallets_user_id ON wallets(user_id);

-- 4. Products Table
CREATE TABLE products (
    id BIGSERIAL PRIMARY KEY,
    seller_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(150) NOT NULL,
    description TEXT,
    price NUMERIC(10, 2) NOT NULL,
    category VARCHAR(50) NOT NULL,
    package_tier VARCHAR(30) NOT NULL,
    max_transit_minutes INT NOT NULL DEFAULT 60,
    pickup_location GEOMETRY(Point, 4326) NOT NULL,
    pickup_address VARCHAR(255) NOT NULL,
    is_available BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_package_tier CHECK (package_tier IN ('BACKPACK', 'TWO_WHEELER_FOOTBOARD', 'CAR_TRUNK'))
);

CREATE INDEX idx_products_seller_id ON products(seller_id);
CREATE INDEX idx_products_pickup_location ON products USING GIST(pickup_location);

-- 5. Commuter Trips Table
CREATE TABLE commuter_trips (
    id BIGSERIAL PRIMARY KEY,
    commuter_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    origin_point GEOMETRY(Point, 4326) NOT NULL,
    destination_point GEOMETRY(Point, 4326) NOT NULL,
    route_path GEOMETRY(LineString, 4326) NOT NULL,
    departure_time TIMESTAMP WITH TIME ZONE NOT NULL,
    max_detour_minutes INT NOT NULL DEFAULT 15,
    available_capacity_tier VARCHAR(30) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'OPEN',
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_trip_capacity_tier CHECK (available_capacity_tier IN ('BACKPACK', 'TWO_WHEELER_FOOTBOARD', 'CAR_TRUNK')),
    CONSTRAINT chk_trip_status CHECK (status IN ('OPEN', 'ACTIVE', 'COMPLETED', 'CANCELLED'))
);

CREATE INDEX idx_commuter_trips_commuter_id ON commuter_trips(commuter_id);
CREATE INDEX idx_commuter_trips_origin ON commuter_trips USING GIST(origin_point);
CREATE INDEX idx_commuter_trips_destination ON commuter_trips USING GIST(destination_point);
CREATE INDEX idx_commuter_trips_route_path ON commuter_trips USING GIST(route_path);
CREATE INDEX idx_commuter_trips_status ON commuter_trips(status);

-- 6. Orders Table
CREATE TABLE orders (
    id BIGSERIAL PRIMARY KEY,
    buyer_id BIGINT NOT NULL REFERENCES users(id),
    seller_id BIGINT NOT NULL REFERENCES users(id),
    commuter_id BIGINT REFERENCES users(id),
    trip_id BIGINT REFERENCES commuter_trips(id),
    product_id BIGINT NOT NULL REFERENCES products(id),
    drop_location GEOMETRY(Point, 4326) NOT NULL,
    drop_address VARCHAR(255) NOT NULL,
    item_amount NUMERIC(10, 2) NOT NULL,
    delivery_fee NUMERIC(10, 2) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'CREATED',
    pickup_otp_hash VARCHAR(255),
    delivery_otp_hash VARCHAR(255),
    pickup_photo_url VARCHAR(255),
    delivery_photo_url VARCHAR(255),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_order_status CHECK (status IN ('CREATED', 'MATCHED', 'PICKED_UP', 'IN_TRANSIT', 'DELIVERED', 'COMPLETED', 'CANCELLED'))
);

CREATE INDEX idx_orders_buyer_id ON orders(buyer_id);
CREATE INDEX idx_orders_seller_id ON orders(seller_id);
CREATE INDEX idx_orders_commuter_id ON orders(commuter_id);
CREATE INDEX idx_orders_trip_id ON orders(trip_id);
CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_orders_drop_location ON orders USING GIST(drop_location);

-- 7. Wallet Ledger Table (Immutable Audit Trail)
CREATE TABLE wallet_ledger (
    id BIGSERIAL PRIMARY KEY,
    wallet_id BIGINT NOT NULL REFERENCES wallets(id) ON DELETE CASCADE,
    order_id BIGINT REFERENCES orders(id) ON DELETE SET NULL,
    amount NUMERIC(12, 2) NOT NULL,
    transaction_type VARCHAR(30) NOT NULL,
    reference_note VARCHAR(255),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_transaction_type CHECK (transaction_type IN ('TOP_UP', 'ESCROW_LOCK', 'SELLER_PAYOUT', 'COMMUTER_PAYOUT', 'REFUND'))
);

CREATE INDEX idx_wallet_ledger_wallet_id ON wallet_ledger(wallet_id);
CREATE INDEX idx_wallet_ledger_order_id ON wallet_ledger(order_id);
CREATE INDEX idx_wallet_ledger_created_at ON wallet_ledger(created_at);
