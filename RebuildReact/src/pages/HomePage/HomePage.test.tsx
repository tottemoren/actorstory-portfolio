import '@testing-library/jest-dom/vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import HomePage from './HomePage'

vi.mock('../../utils/redirect', () => ({ goToLogin: vi.fn() }))

const now = new Date('2026-12-11T12:00:00Z')

const memos = [
  { id: 1, title: '古いメモ', content: '', writingDirection: 'horizontal', updatedAt: '2026-12-11T09:00:00Z',
    theme: { id: 3, code: 'CHARACTER', name: 'キャラ設定' } },
  { id: 2, title: '新しいメモ', content: '', writingDirection: 'horizontal', updatedAt: '2026-12-11T11:55:00Z', theme: null },
  { id: 3, title: 'ずっと前のメモ', content: 'あ'.repeat(200), writingDirection: 'horizontal', updatedAt: '2026-11-01T00:00:00Z',
    theme: { id: 20, code: null, name: '没ネタ' } },
]
const stories = [
  { id: 7, title: '新しい話', summary: '雨の日のあらすじ', genres: ['ミステリー'], writingDirection: 'VERTICAL', updatedAt: '2026-12-10T12:00:00Z' },
  { id: 8, title: '古い話', summary: '', genres: [], writingDirection: 'VERTICAL', updatedAt: '2026-12-08T12:00:00Z' },
]

const mangas = [
  { id: 4, title: '灯台の漫画', boardId: 30, updatedAt: '2026-12-11T11:00:00Z' },
  { id: 5, title: '前の漫画', boardId: 30, updatedAt: '2026-12-01T00:00:00Z' },
]
const mangaDetail = {
  id: 4, title: '灯台の漫画', updatedAt: '2026-12-11T11:00:00Z',
  board: { id: 30, title: 'ボード', stories: [] },
  episodes: [{ id: 1, spreads: [
    { id: 11, pages: [{ id: 1, items: [{ id: 1, type: 'FRAME', x: 10, y: 10, width: 500, height: 500, zIndex: 0, children: [] }] }, { id: 2, items: [] }] },
    { id: 12, pages: [{ id: 3, items: [] }, { id: 4, items: [] }] },
  ] }],
}
const boards = [
  { id: 30, title: '灯台のボード', concept: '海辺の町の3話', stories: [{ id: 7, title: '新しい話' }], mangaCount: 2, updatedAt: '2026-12-11T10:00:00Z' },
  { id: 31, title: '使っていないボード', concept: null, stories: [], mangaCount: 0, updatedAt: '2026-11-30T00:00:00Z' },
]
const folders = [{ id: 40, name: '人物の絵', iconMaterialId: 52, updatedAt: '2026-12-11T08:00:00Z' }]
const materials = [
  { id: 51, folderId: 40, fileName: 'a.png', url: '/images/a.png' },
  { id: 52, folderId: 40, fileName: 'b.png', url: '/images/b.png' },
]

function respond(url: string) {
  if (url.includes('/dialogues')) return { items: [{ id: 1, storyId: 7, orderNo: 1, talkerName: 'ミカ', line: 'また明日' }] }
  if (url.includes('/api/memos')) return { items: memos }
  if (url.includes('/api/stories')) return { items: stories }
  if (url.match(/\/api\/mangas\/\d+/)) return mangaDetail
  if (url.includes('/api/mangas')) return { items: mangas }
  if (url.includes('/api/boards')) return { items: boards }
  if (url.includes('/materials')) return { items: materials }
  if (url.includes('/api/folders')) return { items: folders }
  return { items: [] }
}

// 表示する種類を選んだ状態で始める（ブラウザに覚えた値と同じ形）
// ヘッダーの種類の切り替えのボタン（左のメニューにも同じ名前があるので、まとまりの中から探す）
function kindButton(name: string) {
  return within(screen.getByRole('group', { name: '表示する種類' })).getByRole('button', { name })
}

function onlyKinds(...kinds: string[]) {
  localStorage.setItem('homeKinds', JSON.stringify(kinds))
}

function titles() {
  return screen.getAllByRole('listitem').map((item) => item.querySelector('.home-page-card-title')?.textContent)
}

describe('HomePage', () => {
  beforeEach(() => {
    localStorage.clear()
    onlyKinds('memo')
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(now)
    vi.stubGlobal(
      'fetch',
      vi.fn((url: string) => Promise.resolve(new Response(JSON.stringify(respond(String(url))))))
    )
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  test('テーマのあるアイデア帳は、カードと詳しく見る画面に、テーマの名札を出す（なしは出さない）', async () => {
    render(<MemoryRouter><HomePage /></MemoryRouter>)

    expect(await screen.findByText('新しいメモ')).toBeInTheDocument()
    const [newest, old, oldest] = screen.getAllByRole('listitem')
    expect(newest.querySelector('.home-label')).toBeNull()
    expect(within(old).getByText('キャラ設定')).toHaveClass('home-label')
    expect(within(oldest).getByText('没ネタ')).toHaveClass('home-label')

    await userEvent.click(within(old).getByRole('button', { name: /古いメモ/ }))
    expect(within(screen.getByRole('article')).getByText('キャラ設定')).toHaveClass('home-label')
  })

  test('アイデア帳を更新が新しい順に並べ、更新の時刻と件数を出す', async () => {
    render(<MemoryRouter><HomePage /></MemoryRouter>)

    expect(await screen.findByText('新しいメモ')).toBeInTheDocument()
    expect(titles()).toEqual(['新しいメモ', '古いメモ', 'ずっと前のメモ'])
    expect(screen.getByText('3件')).toBeInTheDocument()

    const newest = screen.getAllByRole('listitem')[0]
    expect(within(newest).getByText('更新 5分前')).toBeInTheDocument()
    expect(screen.getByText('更新 3時間前')).toBeInTheDocument()
    expect(screen.getByText('更新 2026/11/01')).toBeInTheDocument()
  })

  test('最初は全部の種類を選んだ状態で、種類を混ぜて新しい順に並べ、種類の名札を付ける', async () => {
    localStorage.clear()
    render(<MemoryRouter><HomePage /></MemoryRouter>)
    await screen.findByText('新しいメモ')

    expect(titles()).toEqual([
      '新しいメモ', '灯台の漫画', '灯台のボード', '古いメモ', '人物の絵', '新しい話', '古い話', '前の漫画', '使っていないボード', 'ずっと前のメモ',
    ])
    expect(screen.getByText('10件')).toBeInTheDocument()
    for (const kind of ['漫画', 'イラスト', '白紙ボード', 'ストーリー', 'アイデア']) {
      expect(kindButton(kind)).toHaveAttribute('aria-pressed', 'true')
    }
    const manga = screen.getAllByRole('listitem')[1]
    expect(manga).toHaveClass('home-kind-manga', 'home-page-card-large')
    expect(within(manga).getByText('漫画')).toHaveClass('home-kind-label')
    // 1枚目の見開きのサムネイル（コマ枠を1つ描く）
    await waitFor(() => expect(manga.querySelector('svg [data-kind="frame"]')).not.toBeNull())
    // イラストは、フォルダのアイコンに選んだ絵
    expect(screen.getAllByRole('listitem')[4].querySelector('img')).toHaveAttribute('src', '/images/b.png')
  })

  test('種類のボタンで入れる・外す。選んだ状態はブラウザに覚える', async () => {
    const user = userEvent.setup()
    render(<MemoryRouter><HomePage /></MemoryRouter>)
    await screen.findByText('新しいメモ')

    await user.click(kindButton('ストーリー'))
    await user.click(kindButton('アイデア'))

    expect(titles()).toEqual(['新しい話', '古い話'])
    expect(screen.getByText('2件')).toBeInTheDocument()
    expect(kindButton('アイデア')).toHaveAttribute('aria-pressed', 'false')
    expect(JSON.parse(localStorage.getItem('homeKinds')!)).toEqual(['story'])
  })

  test('「すべて」は全部選び、全部選ばれていれば全部外す。何も選ばれていないと案内を出す', async () => {
    const user = userEvent.setup()
    render(<MemoryRouter><HomePage /></MemoryRouter>)
    await screen.findByText('新しいメモ')

    await user.click(kindButton('すべて'))
    expect(await screen.findByText('10件')).toBeInTheDocument()

    await user.click(kindButton('すべて'))
    expect(screen.getByText('表示する種類を選んでください')).toBeInTheDocument()
    expect(screen.queryByRole('listitem')).not.toBeInTheDocument()
    expect(JSON.parse(localStorage.getItem('homeKinds')!)).toEqual([])
  })

  test('漫画を詳しく見ると、1話の見開きを並べ、「編集」で漫画作成画面へ', async () => {
    renderAt('/home?open=manga-4')

    expect(await screen.findByRole('heading', { name: '灯台の漫画' })).toBeInTheDocument()
    await waitFor(() => expect(document.querySelectorAll('.home-detail-spread')).toHaveLength(2))
    expect(screen.getByRole('link', { name: '編集' })).toHaveAttribute('href', '/CreateMangaPage?mangaId=4')
  })

  test('イラストを詳しく見ると、フォルダの素材を並べる', async () => {
    renderAt('/home?open=illustration-40')

    expect(await screen.findByRole('heading', { name: '人物の絵' })).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'a.png' })).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'b.png' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '編集' })).toHaveAttribute('href', '/IllustrationPage')
  })

  test('白紙ボードの「編集」は、ボードを使ういちばん新しい漫画へ。使う漫画が無ければ出さない', async () => {
    renderAt('/home?open=board-30')
    expect(await screen.findByRole('heading', { name: '灯台のボード' })).toBeInTheDocument()
    expect(screen.getByText('海辺の町の3話')).toBeInTheDocument()
    expect(screen.getByText('新しい話')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '編集' })).toHaveAttribute('href', '/CreateMangaPage?mangaId=4')
  })

  test('使う漫画が無い白紙ボードには「編集」を出さず、漫画一覧から作れることを知らせる', async () => {
    renderAt('/home?open=board-31')
    expect(await screen.findByRole('heading', { name: '使っていないボード' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: '編集' })).not.toBeInTheDocument()
    expect(screen.getByText(/このボードを使う漫画はまだありません/)).toBeInTheDocument()
  })

  test('読み込めなかった種類があると知らせ、読めた種類は出す', async () => {
    localStorage.clear()
    vi.stubGlobal(
      'fetch',
      vi.fn((url: string) =>
        String(url).includes('/api/boards')
          ? Promise.resolve(new Response('{}', { status: 500 }))
          : Promise.resolve(new Response(JSON.stringify(respond(String(url)))))
      )
    )
    render(<MemoryRouter><HomePage /></MemoryRouter>)

    expect(await screen.findByText(/読み込めなかった物があります/)).toBeInTheDocument()
    expect(await screen.findByText('新しいメモ')).toBeInTheDocument()
    expect(screen.queryByText('灯台のボード')).not.toBeInTheDocument()
  })

  test('中身の量でカードの大きさを変える', async () => {
    render(<MemoryRouter><HomePage /></MemoryRouter>)
    await screen.findByText('新しいメモ')

    const cards = screen.getAllByRole('listitem')
    expect(cards[0]).toHaveClass('home-page-card-small')
    expect(cards[2]).toHaveClass('home-page-card-large')
  })

  test('漫画の中身は、詳しく見る画面と一覧を行き来しても読み直さない', async () => {
    onlyKinds('manga')
    const user = userEvent.setup()
    renderAt('/home')
    await user.click(await screen.findByText('灯台の漫画'))
    await waitFor(() => expect(document.querySelectorAll('.home-detail-spread')).toHaveLength(2))
    await user.click(screen.getByRole('button', { name: '← 一覧へ' }))
    await screen.findByText('灯台の漫画')

    const calls = vi.mocked(fetch).mock.calls.map(([url]) => String(url)).filter((url) => /\/api\/mangas\/4$/.test(url))
    expect(calls).toHaveLength(1)
  })

  test('素材を読めないフォルダがあっても、ほかのイラストは出す', async () => {
    onlyKinds('illustration')
    vi.stubGlobal(
      'fetch',
      vi.fn((url: string) =>
        String(url).includes('/api/folders/41/materials')
          ? Promise.resolve(new Response('{}', { status: 500 }))
          : Promise.resolve(new Response(JSON.stringify(
              String(url).endsWith('/api/folders')
                ? { items: [...folders, { id: 41, name: '読めないフォルダ', iconMaterialId: null, updatedAt: '2026-12-01T00:00:00Z' }] }
                : respond(String(url))
            )))
      )
    )
    render(<MemoryRouter><HomePage /></MemoryRouter>)

    expect(await screen.findByText(/読み込めなかった物があります/)).toBeInTheDocument()
    expect(screen.getByText('人物の絵')).toBeInTheDocument()
    expect(screen.getByText('読めないフォルダ')).toBeInTheDocument()
    expect(screen.getAllByRole('listitem')[0].querySelector('img')).toHaveAttribute('src', '/images/b.png')
  })

  test('カードを押すと、中央の枠が全文を見る画面に切り替わり、「← 一覧へ」で戻る', async () => {
    const user = userEvent.setup()
    renderAt('/home')
    await user.click(await screen.findByText('ずっと前のメモ'))

    expect(screen.getByRole('heading', { name: 'ずっと前のメモ' })).toBeInTheDocument()
    expect(screen.getByText('あ'.repeat(200))).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '編集' })).toHaveAttribute('href', '/MemoPage?memoId=3')
    expect(screen.queryByRole('button', { name: /削除/ })).not.toBeInTheDocument()
    expect(screen.getByTestId('location')).toHaveTextContent('/home?open=memo-3')

    await user.click(screen.getByRole('button', { name: '← 一覧へ' }))
    expect(screen.getByText('3件')).toBeInTheDocument()
    expect(screen.getByTestId('location')).toHaveTextContent(/^\/home$/)
  })

  test('URL（?open=story-7）から、ストーリーのあらすじ・ジャンル・セリフを出す', async () => {
    renderAt('/home?open=story-7')

    expect(await screen.findByRole('heading', { name: '新しい話' })).toBeInTheDocument()
    expect(within(screen.getByRole('article')).getByText('ストーリー')).toHaveClass('home-kind-label')
    expect(screen.getByText('雨の日のあらすじ')).toBeInTheDocument()
    expect(screen.getByText('ミステリー')).toBeInTheDocument()
    expect(await screen.findByText('また明日')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '編集' })).toHaveAttribute('href', '/StoryCreatePage?storyId=7')
  })

  test('見つからない物は「見つかりませんでした」と出し、編集は出さない', async () => {
    renderAt('/home?open=memo-99')

    expect(await screen.findByText('見つかりませんでした。消されたか、開けない物です。')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: '編集' })).not.toBeInTheDocument()
  })

  test('カードの文字をドラッグで選んだときは、画面を切り替えない', async () => {
    renderAt('/home')
    const title = await screen.findByText('新しいメモ')
    vi.spyOn(window, 'getSelection').mockReturnValue({
      isCollapsed: false,
      toString: () => '新しい',
      anchorNode: title.firstChild,
    } as unknown as Selection)

    title.closest('li')!.click()

    expect(screen.getByText('3件')).toBeInTheDocument()
    expect(screen.getByTestId('location')).toHaveTextContent(/^\/home$/)
  })
})

function LocationProbe() {
  const location = useLocation()
  return <p data-testid="location">{location.pathname + location.search}</p>
}

function renderAt(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/home" element={<><HomePage /><LocationProbe /></>} />
      </Routes>
    </MemoryRouter>
  )
}
