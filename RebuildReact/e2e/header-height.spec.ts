// ヘッダーの高さと、中身の上下の位置が、全画面で同じであること（theme.css の --header-height）。
// 画面を移るたびにヘッダーがずれて見えないようにするため。CSS の効き方は jsdom では測れないので、本物のブラウザで測る

import { expect, test, type Page } from '@playwright/test'

import { registerAndLogin } from './support/account'

type HeaderBox = { height: number; logoCenterY: number; logoutCenterY: number; contentTop: number }

async function measureHeader(page: Page): Promise<HeaderBox> {
  // 画面のデータを読み終えて、ヘッダーの中身が出そろってから測る
  await expect(page.locator('.HomePagetop')).toBeVisible()
  await expect(page.getByRole('button', { name: 'ログアウト' })).toBeVisible()
  const box = async (selector: string) => (await page.locator(selector).boundingBox())!
  const centerY = async (selector: string) => {
    const { y, height } = await box(selector)
    return y + height / 2
  }
  return {
    height: (await box('.HomePagetop')).height,
    logoCenterY: await centerY('.Logomark'),
    logoutCenterY: await centerY('.logout-button'),
    contentTop: (await box('.container')).y,
  }
}

test('ヘッダーの高さと、ロゴ・ログアウトの位置が、ホームとほかの画面で同じ', async ({ page }) => {
  const inviteCode = process.env.E2E_INVITE_CODE
  test.skip(!inviteCode, '環境変数 E2E_INVITE_CODE が無いので飛ばす')
  test.setTimeout(60_000)
  await page.setViewportSize({ width: 1440, height: 900 })

  await registerAndLogin(page, inviteCode!)

  // 漫画作成画面も測るため、ストーリーを1つ作り、そこから漫画を作る
  const storyTitle = `高さの話${Date.now() % 10000}`
  await page.goto('/StoryCreatePage')
  await page.getByLabel('タイトル', { exact: true }).fill(storyTitle)
  await page.getByRole('button', { name: '保存', exact: true }).click()
  await expect(page.getByText('保存しました。')).toBeVisible()

  // 漫画作成画面のヘッダーには素材フォルダの帯も入るので、フォルダを1つ作っておく
  await page.goto('/IllustrationPage')
  await page.getByRole('button', { name: /新しいフォルダを作る/ }).click()
  await page.getByPlaceholder('新しいフォルダの名前').fill('高さの素材')
  await page.getByRole('button', { name: '作る', exact: true }).click()
  await expect(page.getByRole('complementary', { name: '素材' }).getByRole('heading', { name: '高さの素材' })).toBeVisible()

  await page.goto('/home')
  // ホームはヘッダーに切り替えのボタン（2段目）があり、いちばん中身が多い。これに合わせる
  await expect(page.locator('.header-center-secondary')).toBeVisible()
  const home = await measureHeader(page)
  expect(home.height).toBe(96)

  const others: [string, string][] = [
    ['漫画一覧', '/MangaListPage'],
    ['素材', '/IllustrationPage'],
    ['アイデア帳', '/MemoPage'],
    ['ストーリー', '/StoryCreatePage'],
  ]
  for (const [name, path] of others) {
    await page.goto(path)
    expect(await measureHeader(page), name).toEqual(home)
  }

  await page.goto('/MangaListPage')
  await page.getByRole('button', { name: /新規で漫画を作成する/ }).click()
  await page.getByRole('dialog', { name: '何から漫画を作りますか？' }).getByRole('button', { name: new RegExp(storyTitle) }).click()
  await expect(page).toHaveURL(/\/CreateMangaPage\?mangaId=\d+/)
  await expect(page.getByLabel('編集中の見開き').locator('canvas').first()).toBeVisible()
  await expect(page.getByRole('button', { name: '高さの素材' })).toBeVisible()
  expect(await measureHeader(page), '漫画作成').toEqual(home)

  // 漫画作成画面のヘッダーは中身が多い。「保存していない変更があります」が出ても高さが変わらない
  await page.getByRole('button', { name: '吹き出しを追加' }).click()
  await page.keyboard.press('Escape')
  await expect(page.getByText('保存していない変更があります', { exact: true })).toBeVisible()
  expect(await measureHeader(page), '漫画作成（保存していない変更あり）').toEqual(home)
})
