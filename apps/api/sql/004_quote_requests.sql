BEGIN;
ALTER TABLE preco_certo.orders
    ADD COLUMN IF NOT EXISTS calculated_total numeric(12,2),
    ADD COLUMN IF NOT EXISTS total_adjustment numeric(12,2),
    ADD COLUMN IF NOT EXISTS distance_source varchar(10);
CREATE TABLE IF NOT EXISTS preco_certo.quote_requests (
    business_id numeric(19,0) NOT NULL REFERENCES preco_certo.businesses(id),
    request_key varchar(128) NOT NULL,
    input_hash char(64) NOT NULL,
    response_body text NOT NULL,
    PRIMARY KEY (business_id, request_key)
);
COMMIT;
