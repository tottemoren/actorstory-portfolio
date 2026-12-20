// 最初の1本の流れ（ロードマップ 段階2a。手で確かめる手順は docs/06-test/README.md の「最初の1本の流れ」）。
// 登録 → ストーリー → 漫画を作る → 素材フォルダと画像 → 素材をコマ枠へ → 吹き出し → 見開きを足す → 保存 → 見開き PNG の書き出し
//
// キャンバス（Konva）の中身は画面の部品として読めないので、置いた結果は「保存のときにサーバーへ送られ、返ってきた中身」で確かめる

import { readFile } from 'node:fs/promises'
import { crc32, deflateSync } from 'node:zlib'
import { expect, test, type Download, type Response } from '@playwright/test'

import { registerAndLogin } from './support/account'

type SavedItem = { type: string; materialId?: number; text?: string; children?: SavedItem[] }
type SavedSpread = { id: number; pages: { items: SavedItem[] }[] }

// 書き出しの大きさ（仮の原稿用紙の B4 を約200dpi。設計ルール M7）
const EXPORT_WIDTH = 4000
const EXPORT_HEIGHT = 2828

// テスト用の画像（架空の図形だけ。240×320 の水色の地に、紺の四角）を、その場で PNG にする
function makeTestImage(): Buffer {
  const width = 240
  const height = 320
  // 1行ごとに、先頭へ「並べ方の種類」（0 = そのまま）を1バイト付ける
  const rows = Buffer.alloc((width * 3 + 1) * height)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const inSquare = x >= 60 && x < 180 && y >= 100 && y < 260
      const color = inSquare ? [0x27, 0x41, 0xb8] : [0x9d, 0xb8, 0xe0]
      rows.set(color, y * (width * 3 + 1) + 1 + x * 3)
    }
  }
  const chunk = (type: string, data: Buffer) => {
    const body = Buffer.concat([Buffer.from(type, 'ascii'), data])
    const length = Buffer.alloc(4)
    length.writeUInt32BE(data.length)
    const crc = Buffer.alloc(4)
    crc.writeUInt32BE(crc32(body))
    return Buffer.concat([length, body, crc])
  }
  const header = Buffer.alloc(13)
  header.writeUInt32BE(width, 0)
  header.writeUInt32BE(height, 4)
  header.set([8, 2, 0, 0, 0], 8) // 8bit・RGB
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(rows)),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

// PNG の大きさは、ファイルの先頭の IHDR に書いてある（16〜23バイト目）
function pngSize(png: Buffer): { width: number; height: number } {
  expect(png.subarray(1, 4).toString('ascii')).toBe('PNG')
  return { width: png.readUInt32BE(16), height: png.readUInt32BE(20) }
}

function isSpreadSave(response: Response): boolean {
  return response.request().method() === 'PUT' && /\/api\/manga-spreads\/\d+\/items$/.test(response.url())
}

// 見開きの中の物を、枠の中も含めて全部並べる
function allItems(spread: SavedSpread): SavedItem[] {
  const walk = (items: SavedItem[]): SavedItem[] => items.flatMap((item) => [item, ...walk(item.children ?? [])])
  return spread.pages.flatMap((page) => walk(page.items))
}

test('最初の1本の流れ：ストーリーから見開き PNG の書き出しまで', async ({ page }) => {
  const inviteCode = process.env.E2E_INVITE_CODE
  test.skip(!inviteCode, '環境変数 E2E_INVITE_CODE が無いので飛ばす')
  // 登録から書き出しまで通すので、1つのテストとしては長め
  test.setTimeout(120_000)

  const storyTitle = `E2Eの話${Date.now() % 10000}`
  const folderName = 'E2E素材'
  const balloonText = 'こんにちは'

  await test.step('登録してログインする', async () => {
    await registerAndLogin(page, inviteCode!)
  })

  await test.step('ストーリーを作る', async () => {
    await page.goto('/StoryCreatePage')
    await page.getByLabel('タイトル', { exact: true }).fill(storyTitle)
    await page.getByLabel('あらすじ', { exact: true }).fill('E2E のあらすじ')

    await page.getByRole('button', { name: '保存', exact: true }).click()
    await expect(page.getByText('保存しました。')).toBeVisible()
    await expect(page.getByRole('heading', { name: `編集中：${storyTitle}` })).toBeVisible()
  })

  await test.step('素材フォルダを作り、画像を上げる（素材画面）', async () => {
    await page.goto('/IllustrationPage')
    await page.getByRole('button', { name: /新しいフォルダを作る/ }).click()
    await page.getByPlaceholder('新しいフォルダの名前').fill(folderName)
    await page.getByRole('button', { name: '作る', exact: true }).click()

    const palette = page.getByRole('complementary', { name: '素材' })
    await expect(palette.getByRole('heading', { name: folderName })).toBeVisible()
    await palette.getByTestId('material-file-input').setInputFiles({
      name: 'e2e-figure.png',
      mimeType: 'image/png',
      buffer: makeTestImage(),
    })
    await expect(palette.getByRole('img', { name: 'e2e-figure.png' })).toBeVisible()
  })

  const mangaId = await test.step('漫画一覧で新規作成し、ストーリーを選ぶ', async () => {
    await page.goto('/MangaListPage')
    await page.getByRole('button', { name: /新規で漫画を作成する/ }).click()
    const dialog = page.getByRole('dialog', { name: '何から漫画を作りますか？' })
    await dialog.getByRole('button', { name: new RegExp(storyTitle) }).click()

    await expect(page).toHaveURL(/\/CreateMangaPage\?mangaId=\d+/)
    return Number(new URL(page.url()).searchParams.get('mangaId'))
  })

  const canvas = page.getByLabel('編集中の見開き').locator('canvas').first()

  await test.step('基本枠が付いていて、素材をコマ枠（右のページ）へドラッグして置く', async () => {
    await expect(canvas).toBeVisible()
    // 漫画一覧から作った漫画にも、最初の見開きに基本枠が付いている（置き済みなので「基本枠を置く」は押せない）
    await expect(page.getByRole('button', { name: '基本枠を置く' })).toBeDisabled()
    // 新しい漫画は、作ったフォルダが選ばれた状態で開く（フォルダが1つだけのため）
    const material = page.getByRole('complementary', { name: '素材' }).getByRole('img', { name: 'e2e-figure.png' })
    // 絵を読み終えてから運ぶ（運ぶときに絵の元の大きさを使うため）
    await expect.poll(() => material.evaluate((image) => (image as unknown as { naturalWidth: number }).naturalWidth)).toBeGreaterThan(0)

    const box = (await canvas.boundingBox())!
    await material.dragTo(canvas, { targetPosition: { x: box.width * 0.75, y: box.height * 0.5 } })
    // 置けたら、ヘッダーに「保存していない変更があります」が出る
    await expect(page.getByText('保存していない変更があります', { exact: true })).toBeVisible()
  })

  await test.step('画面全体を少しスクロールしても、素材を落とした位置がずれない（左のページの枠に入る）', async () => {
    // 素材の列の上でホイールを回すと、画面全体（ヘッダーごと）がスクロールする
    const scroller = page.locator('.app-wrapper')
    const palette = page.getByRole('complementary', { name: '素材' })
    await palette.hover()
    await page.mouse.wheel(0, 200)
    await expect.poll(() => scroller.evaluate((element) => element.scrollTop)).toBeGreaterThan(100)

    const material = palette.getByRole('img', { name: 'e2e-figure.png' })
    const box = (await canvas.boundingBox())!
    await material.dragTo(canvas, { targetPosition: { x: box.width * 0.25, y: box.height * 0.5 } })
    await scroller.evaluate((element) => element.scrollTo({ top: 0 }))
  })

  await test.step('吹き出しを足して、文字を入れる', async () => {
    await page.getByRole('button', { name: '吹き出しを追加' }).click()
    const textArea = page.getByLabel('吹き出しの文字（Esc で終わる）')
    await expect(textArea).toBeFocused()
    await textArea.fill(balloonText)
    await textArea.press('Escape')
    await expect(textArea).toBeHidden()
  })

  const spreads = page.getByRole('navigation', { name: '見開き' })

  await test.step('見開きを足す', async () => {
    await spreads.getByRole('button', { name: '＋ 見開きを追加' }).click()
    await expect(spreads.getByRole('button', { name: '3–4 ページ', exact: true })).toBeVisible()
  })

  await test.step('保存すると、素材は枠の中に、吹き出しは文字つきで保存される', async () => {
    // 返事は受け取った順に覚えておき、中身は保存が終わってから読む
    const responses: Response[] = []
    const onResponse = (response: Response) => {
      if (isSpreadSave(response)) responses.push(response)
    }
    page.on('response', onResponse)
    await page.getByRole('button', { name: '保存', exact: true }).click()
    await expect(page.getByText('保存しました', { exact: true })).toBeVisible()
    page.off('response', onResponse)

    expect(responses.length).toBeGreaterThan(0)
    const saved = await Promise.all(
      responses.map(async (response) => {
        expect(response.ok()).toBe(true)
        return (await response.json()) as SavedSpread
      })
    )
    const items = saved.flatMap(allItems)
    const frameWithImage = items.find((item) => item.type === 'FRAME' && item.children?.some((child) => child.type === 'IMAGE'))
    expect(frameWithImage, '素材がコマ枠の中に入っている').toBeTruthy()
    // スクロールする前に右のページ、スクロールした後に左のページへ落とした素材が、それぞれのページの枠に入っている
    const first = saved.find((spread) => allItems(spread).some((item) => item.type === 'IMAGE'))!
    for (const pageItems of first.pages) {
      const inFrame = pageItems.items.some((item) => item.type === 'FRAME' && item.children?.some((child) => child.type === 'IMAGE'))
      expect(inFrame, '両方のページの枠に素材が入っている').toBe(true)
    }
    expect(items.some((item) => item.type === 'BALLOON' && item.text === balloonText)).toBe(true)
  })

  await test.step('読み込み直しても、保存した中身が残っている', async () => {
    const loaded = page.waitForResponse(
      (response) => response.request().method() === 'GET' && response.url().endsWith(`/api/mangas/${mangaId}`)
    )
    await page.reload()
    const manga = (await (await loaded).json()) as { episodes: { spreads: SavedSpread[] }[] }
    const savedSpreads = manga.episodes[0].spreads
    expect(savedSpreads).toHaveLength(2)
    const first = allItems(savedSpreads[0])
    expect(first.some((item) => item.type === 'IMAGE')).toBe(true)
    expect(first.some((item) => item.type === 'BALLOON' && item.text === balloonText)).toBe(true)
  })

  await test.step('1–2 ページを、見開きの PNG（4000×2828）で書き出す', async () => {
    await spreads.getByRole('button', { name: '1–2 ページ', exact: true }).click()
    await expect(canvas).toBeVisible()
    // 画面をスクロールした状態でも、書き出しの大きさは変わらない
    await page.locator('.app-wrapper').evaluate((element) => element.scrollTo({ top: 80 }))
    // 置いた素材の絵をまだ読み込んでいると、書き出さずに知らせが出る。そのときは少し待って押し直す
    let file: Download | undefined
    await expect(async () => {
      const download = page.waitForEvent('download', { timeout: 3_000 })
      await page.getByRole('button', { name: '見開きを書き出す（PNG）' }).click()
      file = await download
    }).toPass({ timeout: 30_000 })
    if (!file) throw new Error('書き出しのダウンロードが起きなかった')
    expect(file.suggestedFilename()).toMatch(/_1-2\.png$/)

    const png = await readFile((await file.path())!)
    expect(pngSize(png)).toEqual({ width: EXPORT_WIDTH, height: EXPORT_HEIGHT })
  })
})
