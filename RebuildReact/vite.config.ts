import { defineConfig } from 'vite'
import { configDefaults } from 'vitest/config'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
    globals: true,
    // e2e/ は Playwright のテスト（npm run test:e2e）なので、Vitest では読まない
    exclude: [...configDefaults.exclude, 'e2e/**'],
  },
})