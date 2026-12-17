# Ofício web

Interface responsiva e instalável para gestão de encomendas de confeitaria.

## Stack

- React + TypeScript
- Vite
- React Router
- Tailwind CSS v4
- `vite-plugin-pwa` para manifesto e service worker

## Desenvolvimento

Use Node.js 20.19+ ou 22.12+.

```bash
npm install
npm run dev
```

## Build de produção

```bash
npm run build
npm run preview
```

O cálculo de frete usa o CEP cadastrado em Catálogo → Endereço e o CEP de entrega. Durante o desenvolvimento, o app consulta o servidor de demonstração do OSRM. Para habilitar a rota em um build de produção, configure `VITE_OSRM_BASE_URL` antes de compilar com a URL base de uma instância OSRM que você pode usar nesse ambiente. A instância deve aceitar requisições da origem do app e servir o perfil `driving`.

As telas em `src/app/pages` são o ponto de partida para integrar pedidos, clientes, produtos e agenda à API. O service worker e o manifesto são gerados pelo plugin PWA durante o build.

## Testar a autenticação integrada

Inicie o Spring em `apps/api` com `mvnw.cmd spring-boot:run`. Em outro terminal,
execute `npm run dev` em `apps/web` e abra o endereço exibido pelo Vite.
O Vite encaminha `/api` para `http://localhost:8080`. Se a API usar outra porta,
defina `OFICIO_API_PROXY_TARGET` no ambiente do Vite ou em `apps/web/.env.local`.

Teste criar conta, entrar, editar o perfil, sair e tentar abrir `/dashboard` sem
sessão. Para recuperar a senha ou trocar o e-mail, deixe o SMTP da API disponível.
Com o Mailpit local, consulte as mensagens em http://localhost:8025.

Em implantação, encaminhe `/api` para o Spring na mesma origem em que o front
é servido. O cookie de sessão fica no navegador, e o cliente obtém o token CSRF
antes de enviar operações de escrita.
