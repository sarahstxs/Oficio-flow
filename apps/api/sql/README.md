# Migração de clientes

Com o schema base `preco_certo` criado, execute `001_customer_active.sql` no mesmo banco PostgreSQL que a API usa, antes de iniciar a nova versão. A migração pode ser reaplicada e mantém os registros existentes como ativos.

No Swagger em `/swagger-ui/index.html`, consulte `GET /api/v1/auth/csrf`, faça login e use a seção **Clientes** na mesma aba para reutilizar a sessão.

## Migração do catálogo

Execute `002_catalog_fields.sql` após o schema base e antes de iniciar a API com o catálogo. A migração adiciona precisão, quantidade máxima e descrição de variações. Produtos existentes começam com precisão zero e quantidade máxima sem limite.

No Swagger, a seção **Catálogo** inclui produtos, categorias, unidades, variações e adicionais. Para testar gravações, use a sessão autenticada e o token retornado por `GET /api/v1/auth/csrf`.

## Orçamentos e recebimentos

Execute `003_payment_requests.sql` e `004_quote_requests.sql` em sequência antes de iniciar a API com pedidos.
Configure `OFICIO_ROUTING_OSRM_URL` com a URL base do servidor OSRM para habilitar a distância automática no backend.

## Rascunhos

Execute `005_drafts.sql` para permitir registros parciais e ativar controle de versão e idempotência dos rascunhos.

## Lembretes e PNG

Execute `006_quote_images_reminders.sql` para armazenar os PNGs privados e reagendar lembretes pendentes quando a antecedência ou o fuso mudar. Configure `OFICIO_QUOTE_IMAGES_SIGNING_KEY` em instalações com mais de uma instância para que elas compartilhem a assinatura dos links temporários.

## Histórico de orçamentos

Execute `007_order_snapshots.sql` para guardar o nome da cliente e o contato do negócio na publicação. A migração também atualiza a situação financeira dos pedidos de valor zero na view.
