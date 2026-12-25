// お試しモード：src/api の関数が、サーバーを呼ばずにブラウザの中のお試し用データで動くこと
import * as boardApi from '../api/boards'
import * as folderApi from '../api/folders'
import { ApiError } from '../api/http'
import * as mangaApi from '../api/mangas'
import * as memoThemeApi from '../api/memoThemes'
import * as memoApi from '../api/memos'
import * as storyApi from '../api/stories'
import type { MangaItem } from '../types/Manga'
import { endGuestMode, isGuestMode, startGuestMode } from './guestMode'
import { handleGuestRequest } from './guestServer'

const walk = (items: MangaItem[]): MangaItem[] => items.flatMap((item) => [item, ...walk(item.children ?? [])])

async function errorCodeOf(promise: Promise<unknown>): Promise<string> {
  try {
    await promise
  } catch (error) {
    if (error instanceof ApiError) return error.code
    throw error
  }
  throw new Error('失敗しなかった')
}

describe('お試しモードの差し替え', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('サーバーを呼んではいけない')))
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: vi.fn(() => 'blob:guest/1'), revokeObjectURL: vi.fn() }))
    startGuestMode()
  })

  afterEach(() => {
    endGuestMode()
    vi.unstubAllGlobals()
  })

  test('始めると印が付き、終えると消える', () => {
    expect(isGuestMode()).toBe(true)
    endGuestMode()
    expect(isGuestMode()).toBe(false)
  })

  test('最初に見本（アイデア帳3・ストーリー1・白紙ボード1・素材5枚・漫画1本）が入っていて、サーバーは呼ばない', async () => {
    expect(await memoApi.listMemos()).toHaveLength(3)
    const stories = await storyApi.listStories()
    expect(stories.map((story) => story.title)).toEqual(['【見本】灯台の落とし物'])
    expect(await storyApi.listDialogues(stories[0].id)).toHaveLength(4)
    expect(await boardApi.listBoards()).toHaveLength(1)
    const [folder] = await folderApi.listFolders()
    expect(folder.name).toBe('学校の2人')
    const materials = await folderApi.listMaterials(folder.id)
    expect(materials.map((material) => material.url)).toEqual([
      '/guest/chara-a-smile.png',
      '/guest/chara-a-surprised.png',
      '/guest/chara-b-calm.png',
      '/guest/bg-corridor.png',
      '/guest/fx-focus.png',
    ])

    const [summary] = await mangaApi.listMangas()
    const manga = await mangaApi.getManga(summary.id)
    const items = manga.episodes[0].spreads[0].pages.flatMap((page) => walk(page.items))
    expect(items.filter((item) => item.type === 'FRAME')).toHaveLength(5)
    expect(items.some((item) => item.type === 'BALLOON' && item.writingDirection === 'VERTICAL')).toBe(true)
    expect(items.filter((item) => item.type === 'IMAGE').every((item) => materials.some((m) => m.id === item.materialId))).toBe(true)
    expect(fetch).not.toHaveBeenCalled()
  })

  test('アイデア帳は、作る・直す・消すができ、テーマも付けられる', async () => {
    const themes = await memoThemeApi.listMemoThemes()
    const created = await memoApi.createMemo({ title: 'メモ', content: '本文', writingDirection: 'vertical', themeId: themes[0].id })
    expect(created.theme?.code).toBe('WORLD')
    await memoApi.updateMemo(created.id, { title: '直した', content: '', writingDirection: 'horizontal', themeId: null })
    expect((await memoApi.listMemos())[0]).toMatchObject({ id: created.id, title: '直した', theme: null })
    await memoApi.deleteMemo(created.id)
    expect(await memoApi.listMemos()).toHaveLength(3)
  })

  test('同じ名前のテーマは足せない（決まった7つの名前も含む）', async () => {
    expect(await errorCodeOf(memoThemeApi.createMemoTheme(' 世界観 '))).toBe('THEME_NAME_TAKEN')
    const theme = await memoThemeApi.createMemoTheme('ネタ帳')
    expect(theme).toMatchObject({ code: null, name: 'ネタ帳', memoCount: 0 })
  })

  test('ストーリーから漫画を作ると、ボードと空の見開きができ、保存した配置が残る', async () => {
    const story = await storyApi.createStory({ title: '新しい話', summary: '', genres: ['ほのぼの', 'ホノボノ'], writingDirection: 'HORIZONTAL' })
    expect(story.genres).toEqual(['ほのぼの'])
    const manga = await mangaApi.createManga({ storyId: story.id })
    expect(manga.title).toBe('無題の漫画')
    expect(manga.board.stories).toEqual([{ id: story.id, title: '新しい話', writingDirection: 'HORIZONTAL' }])
    expect((await boardApi.getBoard(manga.board.id)).orientation).toBe('PORTRAIT')

    const spread = manga.episodes[0].spreads[0]
    expect(spread.pages.map((page) => page.items)).toEqual([[], []])
    const saved = await mangaApi.saveSpreadItems(spread.id, {
      pages: [
        {
          pageId: spread.pages[0].id,
          items: [
            {
              type: 'FRAME', x: 0, y: 0, width: 100, height: 100, zIndex: 1,
              children: [{ type: 'IMAGE', materialId: 1, x: 0, y: 0, width: 50, height: 50, zIndex: 1 }],
            },
          ],
        },
        { pageId: spread.pages[1].id, items: [{ type: 'BALLOON', text: 'やあ', writingDirection: 'VERTICAL', x: 0, y: 0, width: 40, height: 80, zIndex: 1 }] },
      ],
    })
    expect(saved.pages[0].items[0].children?.[0]).toMatchObject({ type: 'IMAGE', materialId: 1 })

    const reloaded = await mangaApi.getManga(manga.id)
    expect(reloaded.episodes[0].spreads[0]).toEqual(saved)
    // 使っている漫画があるストーリーは消せない
    expect(await errorCodeOf(storyApi.deleteStory(story.id))).toBe('STORY_IN_USE')
  })

  test('見開きを足す・並べ替える・消す。最後の1つは消せない', async () => {
    const [{ id }] = await mangaApi.listMangas()
    const manga = await mangaApi.getManga(id)
    const episode = manga.episodes[0]
    const added = await mangaApi.addSpread(episode.id)
    const reordered = await mangaApi.reorderSpreads(episode.id, [added.id, episode.spreads[0].id])
    expect(reordered.spreads.map((spread) => spread.id)).toEqual([added.id, episode.spreads[0].id])
    await mangaApi.deleteSpread(added.id)
    expect(await errorCodeOf(mangaApi.deleteSpread(episode.spreads[0].id))).toBe('LAST_SPREAD')
  })

  test('画像はブラウザの中（object URL）に上げる。画像以外は断る', async () => {
    const [folder] = await folderApi.listFolders()
    const material = await folderApi.uploadMaterial(folder.id, new File(['x'], '新しい絵.png', { type: 'image/png' }))
    expect(material).toMatchObject({ folderId: folder.id, fileName: '新しい絵.png', url: 'blob:guest/1' })
    expect(await folderApi.listMaterials(folder.id)).toHaveLength(6)

    const code = await errorCodeOf(folderApi.uploadMaterial(folder.id, new File(['<svg/>'], 'a.svg', { type: 'image/svg+xml' })))
    expect(code).toBe('UNSUPPORTED_IMAGE_TYPE')
  })

  test('素材を消すと、置いた漫画からその配置だけが消える', async () => {
    expect(await folderApi.getMaterialUsage(4)).toEqual({ mangaCount: 1 })
    await folderApi.deleteMaterial(4)
    const [{ id }] = await mangaApi.listMangas()
    const items = (await mangaApi.getManga(id)).episodes[0].spreads[0].pages.flatMap((page) => walk(page.items))
    expect(items.some((item) => item.materialId === 4)).toBe(false)
    expect(items.filter((item) => item.type === 'FRAME')).toHaveLength(5)
  })

  test('漫画が使っているボードから、ストーリーを全部外すことはできない', async () => {
    const [board] = await boardApi.listBoards()
    expect(await errorCodeOf(boardApi.replaceBoardItems(board.id, { stories: [], memos: [] }))).toBe('BOARD_NEEDS_STORY')
  })

  test('やり直すと、変えた中身が最初の見本に戻る', async () => {
    await memoApi.createMemo({ title: '足した', content: '', writingDirection: 'vertical', themeId: null })
    startGuestMode()
    expect(await memoApi.listMemos()).toHaveLength(3)
  })

  test('受け持っていない住所（プロフィール画像の変更など）は「お試し中は使えません」で断る', () => {
    expect(handleGuestRequest('POST', '/api/users/me/profile-image')).toEqual({ status: 403, body: { code: 'GUEST_UNAVAILABLE' } })
  })
})

describe('お試しでないとき', () => {
  afterEach(() => vi.unstubAllGlobals())

  test('今までどおりサーバーを呼ぶ', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({ items: [] }), { status: 200 })))
    expect(await memoApi.listMemos()).toEqual([])
    expect(vi.mocked(fetch).mock.calls[0][0]).toMatch(/\/api\/memos$/)
  })
})
