# Publicar o Ofício no Render

O Render hospeda o front e a API em um único serviço Docker. O navegador chama `/api/v1` no próprio endereço do app, e os dados continuam no PostgreSQL da Aiven.

## Preparar a primeira publicação

1. Confirme que o PostgreSQL da Aiven já tem o schema `preco_certo` e que os scripts pendentes de `apps/api/sql` foram aplicados em ordem. Para a numeração de pedidos, o push e a sessão persistente, confira principalmente `008_business_order_numbers.sql`, `009_push_subscriptions.sql` e `010_remembered_sessions.sql`.
2. Envie ao GitHub a branch com o código do Ofício, o `Dockerfile` e o `render.yaml` da raiz. As variáveis do `.env` da API são cadastradas no Render.
3. No Render, abra **New → Blueprint**, escolha o repositório e a branch, e use o `render.yaml` da raiz. O Blueprint cria o serviço `oficio` com Docker e usa `/healthz` para verificar se ele está respondendo. Se usar **New → Web Service** manualmente, deixe **Root Directory** vazio, selecione **Docker** e use `./Dockerfile`.
4. Preencha as variáveis solicitadas pelo Blueprint usando os valores da API local. Por exemplo, a URL JDBC usa o **hostname do serviço na Aiven**, a porta e o banco: `jdbc:postgresql://HOST:PORTA/BANCO?sslmode=require`. Preserve os parâmetros TLS que sua conexão já usa.

| Variável | O que informar |
| --- | --- |
| `OFICIO_DB_URL` | URL JDBC do PostgreSQL na Aiven. |
| `OFICIO_DB_USER` | Usuário do banco. |
| `OFICIO_DB_PASSWORD` | Senha do banco. |
| `OFICIO_PUSH_PUBLIC_KEY` | Chave pública VAPID já configurada. |
| `OFICIO_PUSH_PRIVATE_KEY` | Chave privada do mesmo par VAPID. |
| `OFICIO_PUSH_SUBJECT` | Contato no formato `mailto:seu-email@exemplo.com`. |

O Blueprint também ativa cookies seguros, limita o pool do PostgreSQL a quatro conexões e gera uma chave para assinar os links de download de orçamento. Se fizer a configuração manual, defina `OFICIO_SECURE_COOKIES=true`, `OFICIO_DB_POOL_MAX=4`, `OFICIO_DB_POOL_MIN_IDLE=0` e um segredo persistente em `OFICIO_QUOTE_IMAGES_SIGNING_KEY`. O Spring usa a variável `PORT` do Render automaticamente.

Para upload de logo, cadastre as três variáveis `OFICIO_CLOUDINARY_*` que já usa localmente. Para confirmação de cadastro, recuperação de senha e lembretes por e-mail, configure o serviço de e-mail usado pela API. O Render bloqueia as portas SMTP 25, 465 e 587 em Web Services gratuitos. As opções de configuração estão no [README da API](../apps/api/README.md).

## Conferir o deploy

- Abra o endereço HTTPS do Render e faça login. Atualize `/calendar` diretamente para conferir a navegação.
- No mesmo endereço, abra `/healthz`. A resposta esperada é HTTP 200 com corpo vazio. Acesse também `/api/v1/auth/csrf` para conferir se a API responde no mesmo domínio.
- Em **Perfil → Notificações de entrega**, ative os avisos no endereço publicado. Confirme um pedido de teste marcado para alguns minutos à frente, de acordo com a antecedência salva no perfil.
- O plano gratuito pode suspender a API quando ociosa. Para lembretes no horário, mantenha a API em um plano que fique ativo.

[Documentação do Render sobre Blueprints](https://render.com/docs/blueprint-spec) · [Limites do plano gratuito](https://render.com/docs/free)
