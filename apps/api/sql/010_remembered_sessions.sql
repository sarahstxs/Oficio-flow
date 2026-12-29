BEGIN;
CREATE TABLE IF NOT EXISTS preco_certo.remembered_sessions (
    token_hash varchar(43) PRIMARY KEY,
    user_id numeric(19,0) NOT NULL REFERENCES preco_certo.users(id) ON DELETE CASCADE,
    password_version varchar(43) NOT NULL,
    expires_at timestamp with time zone NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_remembered_sessions_expires ON preco_certo.remembered_sessions (expires_at);
COMMIT;
