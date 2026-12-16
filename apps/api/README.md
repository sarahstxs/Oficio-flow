# Ofício API

API em Spring Boot com Java 17 ou superior, Maven Wrapper, Spring Data JPA e PostgreSQL.

## Executar localmente

Crie um arquivo local `.env` na pasta `apps/api`. Preencha as três chaves abaixo no formato `CHAVE=valor`, sem aspas. O Git ignora esse arquivo.

| Variável | Valor esperado |
|---|---|
| `OFICIO_DB_URL` | URL JDBC no formato `jdbc:postgresql://HOST:PORTA/BANCO`. Use os parâmetros TLS do seu provedor quando exigidos. |
| `OFICIO_DB_USER` | Usuário do PostgreSQL com acesso ao schema `preco_certo`. |
| `OFICIO_DB_PASSWORD` | Senha do usuário. |

No IntelliJ, selecione `com.oficioflow.api.OficioApiApplication` como classe principal e use `apps/api` como diretório de trabalho. No PowerShell, abra `apps/api` e rode:

```powershell
.\mvnw.cmd spring-boot:run
```

O schema `preco_certo` já deve existir. A API usa as tabelas do banco existente. A inicialização via SQL está desativada e o Hibernate valida o mapeamento das entidades à medida que forem implementadas.

O Spring carrega o `.env` do diretório de trabalho. Variáveis de ambiente do processo podem sobrescrever a configuração local.

## Testar a autenticação no Swagger

Com o PostgreSQL acessível, abra http://localhost:8080/swagger-ui.html.
O contrato em JSON está em http://localhost:8080/v3/api-docs.

1. Execute `GET /api/v1/auth/csrf`. O Swagger usa o cookie `XSRF-TOKEN` para enviar o cabeçalho `X-XSRF-TOKEN`.
2. Execute `POST /api/v1/auth/register` com um e-mail de teste ou `POST /api/v1/auth/login` com uma conta existente. O navegador guarda o cookie de sessão.
3. Execute `GET /api/v1/me` para conferir o perfil e `GET /api/v1/me/stats` para conferir os orçamentos publicados.
4. Execute `GET /api/v1/auth/csrf` novamente antes de fazer outra escrita depois de registrar, entrar ou sair. Use `PATCH /api/v1/me` para alterar o nome e `POST /api/v1/auth/logout` para encerrar a sessão.
5. Fora do Swagger, preserve os cookies entre chamadas. Obtenha o token com `GET /api/v1/auth/csrf` e envie-o no cabeçalho retornado para cada `POST` ou `PATCH`.

Exemplo para o cadastro:

```json
{
  "account": {
    "fullName": "Maria Silva",
    "email": "maria.teste@example.com",
    "password": "UmaSenhaDeTeste123"
  },
  "business": {
    "businessName": "Doces da Maria"
  },
  "address": {
    "postalCode": "18035000",
    "street": "Rua das Flores",
    "streetNumber": "120",
    "district": "Centro",
    "city": "Sorocaba",
    "stateCode": "SP"
  },
  "preferences": {
    "defaultDepositPercent": "50.00",
    "deliveryPricePerKm": "2.50",
    "timeZone": "America/Sao_Paulo",
    "reminderDays": 1
  }
}
```

### E-mail de recuperação e confirmação

Para testar com uma caixa SMTP local, como Mailpit, acrescente estas chaves ao `.env`:

```properties
OFICIO_SMTP_HOST=localhost
OFICIO_SMTP_PORT=1025
OFICIO_SMTP_FROM=oficio@example.com
OFICIO_SMTP_STARTTLS=false
```

Para um provedor externo com STARTTLS, configure host, porta, remetente,
`OFICIO_SMTP_USER` e `OFICIO_SMTP_PASSWORD`, com `OFICIO_SMTP_STARTTLS=true`.
Reinicie a API depois de alterar o arquivo.

- Recuperação: chame `POST /api/v1/auth/password-reset/requests` com o e-mail da conta.
  Leia o código enviado, use-o com o mesmo e-mail em `/verify` e use o token retornado
  em `/confirm` junto da nova senha. O código expira em 10 minutos e o token em 15 minutos.
- Troca de e-mail: com sessão ativa, envie o novo `email` e `currentPassword` em
  `PATCH /api/v1/me`. Confirme o novo endereço e o token recebido em
  `POST /api/v1/me/email/confirm`.
- Sem SMTP configurado, as rotas que precisam iniciar o envio retornam `503`.
  Os códigos e tokens enviados por e-mail ficam fora das respostas e dos logs.

A proteção contra tentativas mantém contadores em memória nesta versão e considera
uma instância da API. Use `OFICIO_SECURE_COOKIES=true` ao servir a API por HTTPS.
