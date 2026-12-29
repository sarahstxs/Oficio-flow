import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig(({ mode }) => {
  const { OFICIO_API_PROXY_TARGET = 'http://localhost:8080' } = loadEnv(mode, '.', 'OFICIO_')
  const proxy = { '/api': { target: OFICIO_API_PROXY_TARGET, changeOrigin: true } }

  return {
    server: { proxy },
    preview: { proxy },
    plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      devOptions: { enabled: true },
      includeAssets: ['favicon.svg'],
      manifest: {
        name: 'Ofício — gestão do seu ateliê',
        short_name: 'Ofício',
        description: 'Encomendas, clientes e entregas do seu ateliê em um só lugar.',
        lang: 'pt-BR',
        theme_color: '#f8f7f3',
        background_color: '#f8f7f3',
        display: 'standalone',
        start_url: '/',
        icons: [
          { src: '/pwa-192.svg', sizes: '192x192', type: 'image/svg+xml', purpose: 'any' },
          { src: '/pwa-512.svg', sizes: '512x512', type: 'image/svg+xml', purpose: 'any maskable' },
        ],
      },
      workbox: {
        importScripts: ['/delivery-push.js'],
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/api\//],
        globPatterns: ['**/*.{js,css,html,svg,png,ico}'],
      },
    }),
    ],
  }
})
