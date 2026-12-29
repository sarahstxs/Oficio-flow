BEGIN;
ALTER TABLE preco_certo.products
    ADD COLUMN IF NOT EXISTS quantity_precision integer NOT NULL DEFAULT 0
        CHECK (quantity_precision BETWEEN 0 AND 3),
    ADD COLUMN IF NOT EXISTS maximum_quantity numeric(12,3) CHECK (maximum_quantity > 0);
ALTER TABLE preco_certo.product_variants
    ADD COLUMN IF NOT EXISTS description text;
COMMIT;
