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
