-- GullyDrop Schema Migration V5: Commuter Vehicles, Saved Routes & Delivery Issues

CREATE TABLE commuter_vehicles (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    vehicle_type VARCHAR(30) NOT NULL,
    model_name VARCHAR(120) NOT NULL,
    registration_number VARCHAR(40),
    capacity_tier VARCHAR(30) NOT NULL,
    color VARCHAR(40),
    is_primary BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_vehicle_type CHECK (vehicle_type IN ('WALK_TRANSIT', 'BICYCLE', 'TWO_WHEELER', 'CAR')),
    CONSTRAINT chk_vehicle_capacity CHECK (capacity_tier IN ('BACKPACK', 'TWO_WHEELER_FOOTBOARD', 'CAR_TRUNK'))
);

CREATE INDEX idx_commuter_vehicles_user_id ON commuter_vehicles(user_id);

CREATE TABLE saved_routes (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    route_name VARCHAR(120) NOT NULL,
    origin_label VARCHAR(150) NOT NULL,
    origin_latitude DOUBLE PRECISION NOT NULL,
    origin_longitude DOUBLE PRECISION NOT NULL,
    destination_label VARCHAR(150) NOT NULL,
    destination_latitude DOUBLE PRECISION NOT NULL,
    destination_longitude DOUBLE PRECISION NOT NULL,
    preferred_departure_time VARCHAR(20) NOT NULL DEFAULT '09:00',
    days_of_week VARCHAR(60) NOT NULL DEFAULT 'MON-FRI',
    max_detour_minutes INT NOT NULL DEFAULT 15,
    capacity_tier VARCHAR(30) NOT NULL DEFAULT 'BACKPACK',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_saved_route_capacity CHECK (capacity_tier IN ('BACKPACK', 'TWO_WHEELER_FOOTBOARD', 'CAR_TRUNK'))
);

CREATE INDEX idx_saved_routes_user_id ON saved_routes(user_id);

CREATE TABLE delivery_issues (
    id BIGSERIAL PRIMARY KEY,
    order_id BIGINT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    reporter_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    issue_type VARCHAR(60) NOT NULL,
    severity VARCHAR(20) NOT NULL DEFAULT 'MEDIUM',
    notes TEXT NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'OPEN',
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_issue_severity CHECK (severity IN ('LOW', 'MEDIUM', 'HIGH')),
    CONSTRAINT chk_issue_status CHECK (status IN ('OPEN', 'ACKNOWLEDGED', 'RESOLVED'))
);

CREATE INDEX idx_delivery_issues_order_id ON delivery_issues(order_id);
CREATE INDEX idx_delivery_issues_reporter_id ON delivery_issues(reporter_id);
