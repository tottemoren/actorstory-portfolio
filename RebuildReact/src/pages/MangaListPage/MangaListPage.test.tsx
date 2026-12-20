import '@testing-library/jest-dom/vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import MangaListPage from './MangaListPage'
import * as boardApi from '../../api/boards'
import * as mangaApi from '../../api/mangas'
import * as storyApi from '../../api/stories'
import type { MangaDetail } from '../../types/Manga'

vi.mock('../../utils/redirect', () => ({ goToLogin: vi.fn() }))
vi.mock('../../api/mangas')
vi.mock('../../api/stories')
vi.mock('../../api/boards')

function CurrentLocation() {
  const location = useLocation()
  return <p data-testid="location">{location.pathname + location.search}</p>
}

function renderPage() {
  render(
    <MemoryRouter initialEntries={['/MangaListPage']}>
      <Routes>
        <Route path="/MangaListPage" element={<MangaListPage />} />
        <Route path="*" element={<CurrentLocation />} />
      </Routes>
    </MemoryRouter>
  )
}

// 作った漫画には、最初の見開きが1つある（ページは2つで、まだ何も無い）
const created = {
  id: 42,
  episodes: [{ id: 3, spreads: [{ id: 8, pages: [{ id: 15, items: [] }, { id: 16, items: [] }] }] }],
} as unknown as MangaDetail

describe('MangaListPage', () => {
  beforeEach(() => {
    // ヘッダーなど、画面の外側の部品が呼ぶ API
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({ items: [] }))))
    vi.mocked(mangaApi.listMangas).mockResolvedValue([
      { id: 1, title: '最初の漫画', boardId: 1, updatedAt: '2026-11-15T10:00:00Z' },
    ])
    vi.mocked(storyApi.listStories).mockResolvedValue([
      { id: 5, title: '古い話', summary: '', genre: '', updatedAt: '2026-11-01T00:00:00Z' },
      { id: 6, title: '新しい話', summary: 'あらすじ', genre: '', updatedAt: '2026-11-14T00:00:00Z' },
    ] as never)
    vi.mocked(mangaApi.createManga).mockResolvedValue(created)
    vi.mocked(mangaApi.saveSpreadItems).mockImplementation(async (id) => ({ id, pages: [] }))
    vi.mocked(mangaApi.deleteManga).mockResolvedValue()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.resetAllMocks()
  })

  test('作った漫画と、更新日を並べる', async () => {
    renderPage()

    expect(await screen.findByText('最初の漫画')).toBeInTheDocument()
    expect(screen.getByText(/更新 2026\/11\/15/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /新規で漫画を作成する/ })).toBeInTheDocument()
  })

  test('漫画を押すと、その漫画の作成画面へ移る', async () => {
    renderPage()

    await userEvent.click(await screen.findByText('最初の漫画'))

    expect(screen.getByTestId('location')).toHaveTextContent('/CreateMangaPage?mangaId=1')
  })

  test('読み込めなかったときは、知らせを出す', async () => {
    vi.mocked(mangaApi.listMangas).mockRejectedValue(new Error('x'))
    renderPage()

    expect(await screen.findByRole('alert')).toHaveTextContent('漫画の一覧を読み込めませんでした。')
  })

  test('新規作成では、ストーリーを新しい順に出し、選ぶと漫画を作って開く', async () => {
    renderPage()

    await userEvent.click(screen.getByRole('button', { name: /新規で漫画を作成する/ }))
    const dialog = await screen.findByRole('dialog')
    await waitFor(() => expect(dialog.querySelectorAll('.StartMangaDialog-story')).toHaveLength(2))
    const titles = [...dialog.querySelectorAll('.StartMangaDialog-story-title')].map((el) => el.textContent)
    expect(titles).toEqual(['新しい話', '古い話'])

    await userEvent.click(screen.getByRole('button', { name: /新しい話/ }))

    expect(mangaApi.createManga).toHaveBeenCalledWith({ storyId: 6 })
    expect(screen.getByTestId('location')).toHaveTextContent('/CreateMangaPage?mangaId=42')
    // 最初の見開きの両ページに基本枠（コマ枠）を置いて保存してから開く（設計ルール M19）
    expect(mangaApi.saveSpreadItems).toHaveBeenCalledTimes(1)
    const [spreadId, input] = vi.mocked(mangaApi.saveSpreadItems).mock.calls[0]
    expect(spreadId).toBe(8)
    expect(input.pages.map((page) => [page.pageId, page.items.map((item) => item.type)])).toEqual([
      [15, ['FRAME']],
      [16, ['FRAME']],
    ])
  })

  test('「今あるボードから」では、ストーリーの入ったボードを出し、選ぶとそのボードで漫画を作る', async () => {
    vi.mocked(boardApi.listBoards).mockResolvedValue([
      { id: 3, title: '手紙のボード', concept: null, stories: [{ id: 6, title: '新しい話' }, { id: 7, title: '夜の駅' }], mangaCount: 2, updatedAt: '' },
      { id: 4, title: '空のボード', concept: null, stories: [], mangaCount: 0, updatedAt: '' },
    ])
    renderPage()

    await userEvent.click(screen.getByRole('button', { name: /新規で漫画を作成する/ }))
    await userEvent.click(await screen.findByRole('tab', { name: '今あるボードから' }))

    const choice = await screen.findByRole('button', { name: /手紙のボード/ })
    expect(choice).toHaveTextContent('ストーリー：新しい話・夜の駅 ／ 漫画 2本')
    // ストーリーの無いボードからは作れないので出さない
    expect(screen.queryByRole('button', { name: /空のボード/ })).not.toBeInTheDocument()

    await userEvent.click(choice)
    expect(mangaApi.createManga).toHaveBeenCalledWith({ boardId: 3 })
    expect(await screen.findByTestId('location')).toHaveTextContent('/CreateMangaPage?mangaId=42')
  })

  test('基本枠を置けなくても、漫画は作って開く（後から「基本枠を置く」で置ける）', async () => {
    vi.mocked(mangaApi.saveSpreadItems).mockRejectedValue(new Error('x'))
    renderPage()

    await userEvent.click(screen.getByRole('button', { name: /新規で漫画を作成する/ }))
    await userEvent.click(await screen.findByRole('button', { name: /新しい話/ }))

    expect(await screen.findByTestId('location')).toHaveTextContent('/CreateMangaPage?mangaId=42')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  test('作っている途中は、もう一度押しても1つしか作らない', async () => {
    let finish: (value: MangaDetail) => void = () => {}
    vi.mocked(mangaApi.createManga).mockReturnValue(new Promise((resolve) => (finish = resolve)))
    renderPage()

    await userEvent.click(screen.getByRole('button', { name: /新規で漫画を作成する/ }))
    const story = await screen.findByRole('button', { name: /新しい話/ })
    await userEvent.click(story)
    await userEvent.click(story)

    expect(mangaApi.createManga).toHaveBeenCalledTimes(1)
    expect(story).toBeDisabled()
    finish(created)
  })

  test('ストーリーが無いときは、先にストーリーを作るよう案内する', async () => {
    vi.mocked(storyApi.listStories).mockResolvedValue([])
    renderPage()

    await userEvent.click(screen.getByRole('button', { name: /新規で漫画を作成する/ }))
    await userEvent.click(await screen.findByRole('button', { name: 'ストーリーを作る' }))

    expect(screen.getByTestId('location')).toHaveTextContent('/StoryCreatePage')
  })

  test('削除は確かめてから行い、一覧から外す', async () => {
    renderPage()

    await userEvent.click(await screen.findByRole('button', { name: '『最初の漫画』のその他の操作' }))
    await userEvent.click(screen.getByRole('menuitem', { name: '削除' }))
    expect(screen.getByRole('dialog')).toHaveTextContent('『最初の漫画』を削除しますか？')
    expect(mangaApi.deleteManga).not.toHaveBeenCalled()

    await userEvent.click(screen.getByRole('button', { name: '削除' }))

    expect(mangaApi.deleteManga).toHaveBeenCalledWith(1)
    await waitFor(() => expect(screen.queryByText('最初の漫画')).not.toBeInTheDocument())
  })

  test('削除をやめると、何も消さない', async () => {
    renderPage()

    await userEvent.click(await screen.findByRole('button', { name: '『最初の漫画』のその他の操作' }))
    await userEvent.click(screen.getByRole('menuitem', { name: '削除' }))
    await userEvent.click(screen.getByRole('button', { name: 'やめる' }))

    expect(mangaApi.deleteManga).not.toHaveBeenCalled()
    expect(screen.getByText('最初の漫画')).toBeInTheDocument()
  })

  test('削除できなかったときは、知らせを出し、一覧に残す', async () => {
    vi.mocked(mangaApi.deleteManga).mockRejectedValue(new Error('x'))
    renderPage()

    await userEvent.click(await screen.findByRole('button', { name: '『最初の漫画』のその他の操作' }))
    await userEvent.click(screen.getByRole('menuitem', { name: '削除' }))
    await userEvent.click(screen.getByRole('button', { name: '削除' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('漫画を削除できませんでした。')
    expect(screen.getByText('最初の漫画')).toBeInTheDocument()
  })
})
