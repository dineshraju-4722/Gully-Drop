-- GullyDrop Schema Migration V6: Admin Governance, Moderation, Disputes, Audit Logs & Settings

ALTER TABLE users
    ADD COLUMN IF NOT EXISTS is_suspended BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS suspension_reason VARCHAR(500),
    ADD COLUMN IF NOT EXISTS kyc_rejection_reason VARCHAR(500);

ALTER TABLE users DROP CONSTRAINT IF EXISTS chk_kyc_status;
ALTER TABLE users ADD CONSTRAINT chk_kyc_status CHECK (kyc_status IN ('UNVERIFIED', 'PENDING', 'VERIFIED', 'REJECTED'));

ALTER TABLE products
    ADD COLUMN IF NOT EXISTS moderation_status VARCHAR(20) NOT NULL DEFAULT 'APPROVED',
    ADD COLUMN IF NOT EXISTS moderation_note VARCHAR(500);

ALTER TABLE products
    ADD CONSTRAINT chk_product_moderation_status CHECK (moderation_status IN ('APPROVED', 'FLAGGED', 'REMOVED'));

CREATE TABLE disputes (
    id BIGSERIAL PRIMARY KEY,
    order_id BIGINT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    opened_by_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    reason VARCHAR(120) NOT NULL,
    description TEXT NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'OPEN',
    resolution_note TEXT,
    resolved_by_id BIGINT REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_dispute_status CHECK (status IN ('OPEN', 'UNDER_REVIEW', 'RESOLVED_REFUND', 'RESOLVED_RELEASE', 'REJECTED'))
);

CREATE INDEX idx_disputes_order_id ON disputes(order_id);
CREATE INDEX idx_disputes_status ON disputes(status);

CREATE TABLE admin_audit_logs (
    id BIGSERIAL PRIMARY KEY,
    admin_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    action_type VARCHAR(60) NOT NULL,
    target_entity VARCHAR(60) NOT NULL,
    target_id BIGINT,
    details TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_admin_audit_logs_admin_id ON admin_audit_logs(admin_id);
CREATE INDEX idx_admin_audit_logs_created_at ON admin_audit_logs(created_at DESC);

CREATE TABLE platform_settings (
    setting_key VARCHAR(80) PRIMARY KEY,
    setting_value VARCHAR(255) NOT NULL,
    description VARCHAR(255),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO platform_settings (setting_key, setting_value, description) VALUES
    ('corridor.default_radius_meters', '3000', 'Default PostGIS ST_DWithin corridor buffer radius in meters'),
    ('pricing.base_fee', '20.00', 'Base commuter delivery bounty in INR'),
    ('pricing.per_km_rate', '5.00', 'Distance rate per kilometer in INR'),
    ('trust.probation_max_order_amount', '500.00', 'Maximum item amount for commuters with fewer than 5 completed trips'),
    ('trust.min_trips_unrestricted', '5', 'Minimum verified deliveries required to lift probation cap')
ON CONFLICT (setting_key) DO NOTHING;
