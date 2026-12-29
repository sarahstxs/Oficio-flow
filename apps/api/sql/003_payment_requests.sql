BEGIN;
CREATE TABLE IF NOT EXISTS preco_certo.payment_requests (
    business_id numeric(19,0) NOT NULL REFERENCES preco_certo.businesses(id),
    request_key varchar(128) NOT NULL,
    payment_id numeric(19,0) NOT NULL UNIQUE REFERENCES preco_certo.payments(id) ON DELETE CASCADE,
    input_received_at varchar(40),
    received_amount numeric(12,2) NOT NULL,
    order_status varchar(32) NOT NULL,
    PRIMARY KEY (business_id, request_key)
);
COMMIT;
