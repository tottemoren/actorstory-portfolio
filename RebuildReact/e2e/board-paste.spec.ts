// 白紙ボードの文を、原稿の吹き出しに貼る（CreateManga.md の「白紙ボードの文を吹き出しに貼る」）。
// セリフの行を押して選び、原稿の何も無い所（枠の上）を押すと、枠に入った吹き出しができる。もう一度選んでその吹き出しを押すと、改行して後ろに足す。
// キャンバスの中身は画面の部品として読めないので、結果は保存のときにサーバーへ送られ、返ってきた中身で確かめる

import { expect, test, type Response } from '@playwright/test'

import { registerAndLogin } from './support/account'

type SavedItem = { type: string; text?: string; children?: SavedItem[] }
type SavedSpread = { pages: { items: SavedItem[] }[] }

test('白紙ボードのセリフを選び、原稿を押して吹き出しにする', async ({ page }) => {
  const inviteCode = process.env.E2E_INVITE_CODE
  test.skip(!inviteCode, '環境変数 E2E_INVITE_CODE が無いので飛ばす')
  test.setTimeout(90_000)

  const storyTitle = `貼る話${Date.now() % 10000}`
  const line = '手紙を届けに来たんです'

  await test.step('登録して、セリフが1行あるストーリーを作る', async () => {
    await registerAndLogin(page, inviteCode!)
    await page.goto('/StoryCreatePage')
    await page.getByLabel('タイトル', { exact: true }).fill(storyTitle)
    const lineField = page.getByLabel('1行目のセリフ', { exact: true })
    if (!(await lineField.isVisible())) await page.getByRole('button', { name: '行を追加' }).click()
    await page.getByLabel('1行目の人物名', { exact: true }).fill('ユイ')
    await lineField.fill(line)
    await page.getByRole('button', { name: '保存', exact: true }).click()
    await expect(page.getByText('保存しました。')).toBeVisible()
  })

  await test.step('漫画一覧から、そのストーリーで漫画を作る', async () => {
    await page.goto('/MangaListPage')
    await page.getByRole('button', { name: /新規で漫画を作成する/ }).click()
    await page.getByRole('dialog', { name: '何から漫画を作りますか？' }).getByRole('button', { name: new RegExp(storyTitle) }).click()
    await expect(page).toHaveURL(/\/CreateMangaPage\?mangaId=\d+/)
  })

  const canvas = page.getByLabel('編集中の見開き').locator('canvas').first()
  const lineButton = page.getByRole('button', { name: `このセリフを吹き出しに使う：${line}` })
  const bar = page.getByRole('status', { name: '吹き出しに貼る文' })

  await test.step('ボードのセリフを押して選ぶと、画面の下に選んだ文の帯が出る（人物名は入れない）', async () => {
    await expect(canvas).toBeVisible()
    await lineButton.click()
    await expect(lineButton).toHaveAttribute('aria-pressed', 'true')
    await expect(bar).toContainText(`選んだ文：『${line}』`)
    await expect(bar).not.toContainText('ユイ')
  })

  // 右のページの真ん中（基本枠の上）
  const clickRightPage = async () => {
    const box = (await canvas.boundingBox())!
    await canvas.click({ position: { x: box.width * 0.75, y: box.height * 0.5 } })
  }

  await test.step('原稿の何も無い所を押すと吹き出しができ、帯が消える。もう一度選んでその吹き出しを押すと、後ろに足す', async () => {
    await clickRightPage()
    await expect(bar).toBeHidden()
    await expect(page.getByText('保存していない変更があります', { exact: true })).toBeVisible()

    await lineButton.click()
    await expect(bar).toBeVisible()
    await clickRightPage()
    await expect(bar).toBeHidden()
  })

  await test.step('保存すると、吹き出しは枠の中に、2つの文が改行でつながって入っている', async () => {
    const responses: Response[] = []
    const onResponse = (response: Response) => {
      if (response.request().method() === 'PUT' && /\/api\/manga-spreads\/\d+\/items$/.test(response.url())) responses.push(response)
    }
    page.on('response', onResponse)
    await page.getByRole('button', { name: '保存', exact: true }).click()
    await expect(page.getByText('保存しました', { exact: true })).toBeVisible()
    page.off('response', onResponse)

    const saved = (await Promise.all(responses.map((response) => response.json()))) as SavedSpread[]
    const frames = saved.flatMap((spread) => spread.pages.flatMap((p) => p.items)).filter((item) => item.type === 'FRAME')
    const balloons = frames.flatMap((frame) => frame.children ?? []).filter((item) => item.type === 'BALLOON')
    expect(balloons).toHaveLength(1)
    expect(balloons[0].text).toBe(`${line}\n${line}`)
  })
})
