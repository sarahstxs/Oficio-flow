BEGIN;
ALTER TABLE preco_certo.orders
    ADD COLUMN IF NOT EXISTS customer_name_snapshot varchar(160),
    ADD COLUMN IF NOT EXISTS identity_snapshot text;

CREATE OR REPLACE VIEW preco_certo.order_payment_summary AS
SELECT o.id AS order_id,
       o.business_id,
       o.total_amount,
       COALESCE(SUM(p.amount), 0)::numeric(12,2) AS amount_received,
       GREATEST(o.total_amount - COALESCE(SUM(p.amount), 0), 0)::numeric(12,2) AS amount_pending,
       CASE
           WHEN COALESCE(SUM(p.amount), 0) >= o.total_amount THEN 'paid'
           WHEN COALESCE(SUM(p.amount), 0) > 0 THEN 'partial'
           ELSE 'awaiting'
       END AS payment_state,
       COUNT(p.id) > 0 AS has_first_payment
  FROM preco_certo.orders o
  LEFT JOIN preco_certo.payments p ON p.order_id = o.id
 GROUP BY o.id, o.business_id, o.total_amount;
COMMIT;
