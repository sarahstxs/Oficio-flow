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

As telas em `src/app/pages` são o ponto de partida para integrar pedidos, clientes, produtos e agenda à API. O service worker e o manifesto são gerados pelo plugin PWA durante o build.
