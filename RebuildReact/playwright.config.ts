import { defineConfig, devices } from '@playwright/test'

// 相手にするアプリは、手元の Docker（既定）か、環境変数 E2E_BASE_URL で指定した場所。
// アプリの起動はこの設定では行わない（先に docker compose up -d で動かしておく）
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  // 失敗しても結果の画面を自動で開かない（開くと、実行が終わらずに待ち続けるため）
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: process.env.E2E_BASE_URL ?? 'http://localhost:5173',
    trace: 'on-first-retry',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
  ],
})
