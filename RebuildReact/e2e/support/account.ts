import { randomBytes } from 'node:crypto'
import { expect, type Page } from '@playwright/test'

// 毎回違う利用者を登録して、ログインまで済ませる。招待コードは環境変数 E2E_INVITE_CODE から渡す
// （値をコードやログに残さない）。呼ぶ前に、無いときは test.skip で飛ばしておく
export async function registerAndLogin(page: Page, inviteCode: string): Promise<string> {
  // 何度実行しても重複しない名前と、その場で作るパスワード（10〜64文字。設計ルール A6）
  const username = `e2e-${Date.now()}-${randomBytes(2).toString('hex')}`
  const password = randomBytes(12).toString('hex')

  await page.goto('/register')
  await page.getByPlaceholder('ユーザー名').fill(username)
  await page.getByPlaceholder('メールアドレス').fill(`${username}@example.com`)
  await page.getByPlaceholder('パスワード', { exact: true }).fill(password)
  await page.getByPlaceholder('招待コード').fill(inviteCode)

  // 登録に成功すると alert が出てからログイン画面へ戻る
  page.once('dialog', (dialog) => dialog.accept())
  await page.getByRole('button', { name: '登録' }).click()
  await expect(page).toHaveURL(/\/$/)

  await page.getByPlaceholder('ユーザー名').fill(username)
  await page.getByPlaceholder('パスワード').fill(password)
  await page.getByRole('button', { name: 'ログイン' }).click()
  await expect(page).toHaveURL(/\/home$/)

  return username
}
