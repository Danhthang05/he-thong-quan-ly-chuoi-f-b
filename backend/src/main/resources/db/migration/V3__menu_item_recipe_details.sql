-- =============================================================================
-- V3: Recipe & dietary details shown to customers (QR menu) and kitchen (KDS)
-- =============================================================================
ALTER TABLE menu_items
    ADD COLUMN ingredients       VARCHAR(1000),
    ADD COLUMN spices            VARCHAR(500),
    ADD COLUMN allergens         VARCHAR(300),
    ADD COLUMN calories          INTEGER CHECK (calories IS NULL OR calories >= 0),
    ADD COLUMN prep_time_minutes INTEGER CHECK (prep_time_minutes IS NULL OR prep_time_minutes >= 0),
    ADD COLUMN spicy_level       INTEGER NOT NULL DEFAULT 0 CHECK (spicy_level BETWEEN 0 AND 3);
