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
  // 👇 이 부분을 추가하세요!
  server: {
    host: true, // '0.0.0.0'으로 서버를 열어 외부(Docker 호스트) 접근 허용
    port: 5173, // 사용할 포트
    watch: {
      usePolling: true // Docker 볼륨 환경에서 파일 변경 감지를 위함
    }
  }
})