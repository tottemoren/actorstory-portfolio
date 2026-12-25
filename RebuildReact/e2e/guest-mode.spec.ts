// お試しモード（登録せずに試す）：招待コードもサーバーも使わずに、見本の漫画を開いて素材を置き、書き出せる。
// お試し中はサーバーを呼ばないので、アプリの画面（フロント）だけが動いていれば通る

import { readFile } from 'node:fs/promises'
import { expect, test, type Download } from '@playwright/test'

test('お試しモード：登録せずに試す → 見本の漫画に素材を置く → 保存 → 書き出す', async ({ page }) => {
  test.setTimeout(60_000)
  const apiCalls: string[] = []
  page.on('request', (request) => {
    if (new URL(request.url()).pathname.startsWith('/api/')) apiCalls.push(request.url())
  })

  await test.step('ログイン画面の「登録せずに試す」で、ホームへ入る', async () => {
    await page.goto('/')
    await page.getByRole('button', { name: '登録せずに試す' }).click()
    await expect(page).toHaveURL(/\/home$/)
    await expect(page.getByRole('note')).toContainText('お試し中です。閉じると消えます。')
  })

  await test.step('漫画一覧から見本の漫画を開く', async () => {
    await page.getByRole('navigation', { name: 'メインメニュー' }).getByText('漫画創作').click()
    await page.getByRole('button', { name: /【見本】灯台の落とし物/ }).first().click()
    await expect(page).toHaveURL(/\/CreateMangaPage\?mangaId=\d+/)
  })

  const canvas = page.getByLabel('編集中の見開き').locator('canvas').first()

  await test.step('見本の素材を原稿へドラッグして置き、保存する', async () => {
    await expect(canvas).toBeVisible()
    const material = page.getByRole('complementary', { name: '素材' }).getByRole('img', { name: 'chara-a-smile.png' })
    await expect.poll(() => material.evaluate((image) => (image as unknown as { naturalWidth: number }).naturalWidth)).toBeGreaterThan(0)
    const box = (await canvas.boundingBox())!
    await material.dragTo(canvas, { targetPosition: { x: box.width * 0.3, y: box.height * 0.4 } })
    await expect(page.getByText('保存していない変更があります', { exact: true })).toBeVisible()

    await page.getByRole('button', { name: '保存', exact: true }).click()
    await expect(page.getByText('保存しました', { exact: true })).toBeVisible()
  })

  await test.step('見開きを PNG（4000×2828）で書き出す', async () => {
    let file: Download | undefined
    await expect(async () => {
      const download = page.waitForEvent('download', { timeout: 3_000 })
      await page.getByRole('button', { name: '見開きを書き出す（PNG）' }).click()
      file = await download
    }).toPass({ timeout: 30_000 })
    if (!file) throw new Error('書き出しのダウンロードが起きなかった')
    const png = await readFile((await file.path())!)
    expect(png.subarray(1, 4).toString('ascii')).toBe('PNG')
    expect({ width: png.readUInt32BE(16), height: png.readUInt32BE(20) }).toEqual({ width: 4000, height: 2828 })
  })

  // お試し中は、サーバーに何も送らない
  expect(apiCalls).toEqual([])
})
