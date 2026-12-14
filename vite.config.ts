import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
export default defineConfig({
  // GitHub Pages project site: https://<user>.github.io/tpulse/
  // base를 '/'로 두면 /assets/... 로 요청해서 404가 된다. './'로 상대 경로 사용.
  base: './',
  server: {
    // DEV ONLY: Vite dev proxy. Browser -> Vite (same origin, no CORS) -> Naver.
    // Production build / APK does NOT use this. APK calls Naver directly.
    proxy: {
      '/api/naver': {
        target: 'https://polling.finance.naver.com',
        changeOrigin: true,
        secure: true,
        rewrite: (path) => path.replace(/^\/api\/naver/, ''),
        headers: { Referer: 'https://finance.naver.com/' },
      },
    },
  },
  plugins: [react(), VitePWA({ registerType: 'autoUpdate', manifest: { name: 'TPulse', short_name: 'TPulse', start_url: '.', display: 'standalone', background_color: '#ffffff', theme_color: '#111827', icons: [{ src: 'icon-192.png', sizes: '192x192', type: 'image/png' }, { src: 'icon-512.png', sizes: '512x512', type: 'image/png' }] } })],
})
