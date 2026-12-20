import { expect, test } from '@playwright/test'

import { registerAndLogin } from './support/account'

test('ログイン画面が出る', async ({ page }) => {
  await page.goto('/')

  await expect(page.getByPlaceholder('ユーザー名')).toBeVisible()
  await expect(page.getByPlaceholder('パスワード')).toBeVisible()
  await expect(page.getByRole('button', { name: 'ログイン' })).toBeVisible()
})

test('新しい利用者を登録してログインすると、漫画一覧が出る', async ({ page }) => {
  // 招待コードは値をコードやログに残さないよう、環境変数からだけ受け取る
  const inviteCode = process.env.E2E_INVITE_CODE
  test.skip(!inviteCode, '環境変数 E2E_INVITE_CODE が無いので飛ばす')

  await registerAndLogin(page, inviteCode!)

  await page.goto('/MangaListPage')
  await expect(page.getByRole('heading', { name: '漫画', exact: true })).toBeVisible()
})
