# Migração de clientes

Com o schema base `preco_certo` criado, execute `001_customer_active.sql` no mesmo banco PostgreSQL que a API usa, antes de iniciar a nova versão. A migração pode ser reaplicada e mantém os registros existentes como ativos.

No Swagger em `/swagger-ui/index.html`, consulte `GET /api/v1/auth/csrf`, faça login e use a seção **Clientes** na mesma aba para reutilizar a sessão.
