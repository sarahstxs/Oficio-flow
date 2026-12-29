BEGIN;
ALTER TABLE preco_certo.orders
    ALTER COLUMN customer_id DROP NOT NULL,
    ALTER COLUMN fulfillment_type DROP NOT NULL,
    ADD COLUMN IF NOT EXISTS draft_payload text,
    ADD COLUMN IF NOT EXISTS draft_version integer NOT NULL DEFAULT 0;
CREATE TABLE IF NOT EXISTS preco_certo.draft_requests (
    business_id numeric(19,0) NOT NULL REFERENCES preco_certo.businesses(id),
    operation varchar(32) NOT NULL,
    request_key varchar(128) NOT NULL,
    request_hash char(64) NOT NULL,
    response_body text NOT NULL,
    PRIMARY KEY (business_id, operation, request_key)
);
COMMIT;
