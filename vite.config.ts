/// <reference types="vitest/config" />
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  // bkit 훅(.bkit/runtime 로그)과 Playwright MCP(스냅샷)가 프로젝트 안에 파일을 쓰면
  // 브라우저가 전체 새로고침되어 시뮬레이터 진행 상태가 사라지므로 감시에서 제외한다
  server: { watch: { ignored: ['**/.bkit/**', '**/.playwright-mcp/**'] } },
  test: {
    include: ['src/**/*.test.ts'],
  },
})
