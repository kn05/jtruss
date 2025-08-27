import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    vue(),
    vueDevTools(),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    },
  },
  server: {
    host: true, // Docker 컨테이너 외부 접근 허용
    port: 5173,
    watch: {
      usePolling: true // Docker 볼륨 환경에서 파일 변경 감지
    },
    
    // 👇 프록시 설정 추가
    // '/api'로 시작하는 요청을 백엔드 컨테이너로 전달
    proxy: {
      '/api': {
        target: 'http://jtruss-backend:8000',
        changeOrigin: true,
      }
    },

    // 👇 Cloudflare Tunnel 도메인 허용 설정 추가
    allowedHosts: [
      'jtruss.gnugnu.net'
    ]
  }
})