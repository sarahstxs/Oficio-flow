-- Execute no banco da API antes de iniciar a versão com aceite legal.
BEGIN;
ALTER TABLE preco_certo.users ADD COLUMN IF NOT EXISTS terms_version varchar(32);
ALTER TABLE preco_certo.users ADD COLUMN IF NOT EXISTS privacy_version varchar(32);
ALTER TABLE preco_certo.users ADD COLUMN IF NOT EXISTS legal_accepted_at timestamptz;
COMMIT;
