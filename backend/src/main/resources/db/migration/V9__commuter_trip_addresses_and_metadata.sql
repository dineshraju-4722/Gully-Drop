-- GullyDrop Schema Migration V9: Human-readable addresses and route metadata on commuter trips

ALTER TABLE commuter_trips
    ADD COLUMN IF NOT EXISTS origin_address VARCHAR(255),
    ADD COLUMN IF NOT EXISTS destination_address VARCHAR(255),
    ADD COLUMN IF NOT EXISTS route_distance_km DOUBLE PRECISION,
    ADD COLUMN IF NOT EXISTS route_duration_minutes DOUBLE PRECISION,
    ADD COLUMN IF NOT EXISTS routing_source VARCHAR(40);
