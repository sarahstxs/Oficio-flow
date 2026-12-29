BEGIN;
CREATE TABLE IF NOT EXISTS preco_certo.push_subscriptions (
    endpoint varchar(2048) PRIMARY KEY,
    user_id numeric(19,0) NOT NULL REFERENCES preco_certo.users(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_push_subscriptions_user ON preco_certo.push_subscriptions (user_id);
COMMIT;
