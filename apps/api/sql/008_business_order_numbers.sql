BEGIN;

LOCK TABLE preco_certo.orders IN SHARE ROW EXCLUSIVE MODE;

CREATE TABLE IF NOT EXISTS preco_certo.business_order_counters (
    business_id numeric(19,0) PRIMARY KEY REFERENCES preco_certo.businesses(id) ON DELETE CASCADE,
    last_number bigint NOT NULL CHECK (last_number > 0)
);

WITH numbered AS (
    SELECT id, ROW_NUMBER() OVER (PARTITION BY business_id ORDER BY created_at, id)::text AS number
    FROM preco_certo.orders
)
UPDATE preco_certo.orders AS orders
SET order_number = '#' || LPAD(numbered.number, GREATEST(4, LENGTH(numbered.number)), '0')
FROM numbered
WHERE orders.id = numbered.id AND orders.order_number !~ '^#[0-9]+$';

INSERT INTO preco_certo.business_order_counters AS counter (business_id, last_number)
SELECT business_id, MAX(SUBSTRING(order_number FROM 2)::bigint)
FROM preco_certo.orders
GROUP BY business_id
ON CONFLICT (business_id) DO UPDATE
SET last_number = GREATEST(counter.last_number, EXCLUDED.last_number);

UPDATE preco_certo.quote_requests AS request
SET response_body = jsonb_set(request.response_body::jsonb, '{orderNumber}', to_jsonb(orders.order_number))::text
FROM preco_certo.orders AS orders
WHERE request.business_id = orders.business_id
  AND request.response_body::jsonb ->> 'id' = orders.id::text
  AND request.response_body::jsonb ->> 'orderNumber' IS DISTINCT FROM orders.order_number;

UPDATE preco_certo.draft_requests AS request
SET response_body = jsonb_set(request.response_body::jsonb, '{orderNumber}', to_jsonb(orders.order_number))::text
FROM preco_certo.orders AS orders
WHERE request.business_id = orders.business_id
  AND request.operation = 'draft-publish'
  AND request.response_body::jsonb ->> 'id' = orders.id::text
  AND request.response_body::jsonb ->> 'orderNumber' IS DISTINCT FROM orders.order_number;

COMMIT;
