import '@testing-library/jest-dom/vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { StrictMode } from 'react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import CreateMangaPage from './CreateMangaPage'
import * as boardApi from '../../api/boards'
import * as folderApi from '../../api/folders'
import * as mangaApi from '../../api/mangas'
import * as memoApi from '../../api/memos'
import type { BoardDetail } from '../../types/Board'
import type { MangaDetail, MangaSpread } from '../../types/Manga'
import { apiFetch, takeLoginMessage } from '../../utils/api'
import { downloadBlob } from './editor/exportFile'
import { ExportError } from './layout/exportStage'

const exportPng = vi.hoisted(() => vi.fn())

vi.mock('../../utils/redirect', () => ({ goToLogin: vi.fn() }))
vi.mock('../../api/mangas')
vi.mock('../../api/folders')
vi.mock('../../api/stories')
vi.mock('../../api/memos')
vi.mock('../../api/boards')
// 端末への保存（リンクを押す）は jsdom ではできないので、呼ばれたかだけを見る
vi.mock('./editor/exportFile', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./editor/exportFile')>()),
  downloadBlob: vi.fn(),
}))
// キャンバスの中は jsdom では描けないので、置く操作だけを持つ代わりの部品にする（設計ルール P8）
vi.mock('./layout/SpreadCanvas', () => ({
  MATERIAL_DRAG_TYPE: 'application/x-actorstory-material',
  default: ({
    spread,
    onDropMaterial,
    splitMode,
    onSplit,
    editingKey,
    onBalloonTextDone,
    exporterRef,
    pasting,
    onPaste,
  }: {
    spread: MangaSpread
    onDropMaterial: (...args: unknown[]) => void
    splitMode: boolean
    onSplit: (...args: unknown[]) => void
    editingKey: string | null
    onBalloonTextDone: (key: string, text: string) => void
    exporterRef?: { current: unknown }
    pasting?: boolean
    onPaste?: (target: { balloonKey: string } | { point: { x: number; y: number } }) => void
  }) => {
    const firstBalloon = spread.pages
      .flatMap((page) => page.items.flatMap((item) => [item, ...(item.children ?? [])]))
      .find((item) => item.type === 'BALLOON') as { key?: string } | undefined
    // 本物は、キャンバスを PNG に撮る働きを渡す
    if (exporterRef) exporterRef.current = { exportPng }
    return (
      <div data-testid="canvas">
        <span>見開き {spread.id}</span>
        <span data-testid="item-count">{spread.pages.reduce((n, page) => n + page.items.length, 0)}</span>
        <span data-testid="frame-count">
          {spread.pages.reduce((n, page) => n + page.items.filter((item) => item.type === 'FRAME').length, 0)}
        </span>
        <button
          type="button"
          onClick={() =>
            onDropMaterial(10, { spreadX: 1200, spreadY: 100, width: 200, height: 200 }, { x: 1300, y: 200, outsideFrames: false })
          }
        >
          素材を落とす
        </button>
        <span data-testid="order">
          {spread.pages
            .flatMap((page) => page.items)
            .sort((a, b) => a.zIndex - b.zIndex)
            .map((item) => item.type)
            .join(',')}
        </span>
        <span data-testid="balloons">
          {spread.pages
            .flatMap((page) => page.items.flatMap((item) => [item, ...(item.children ?? [])]))
            .filter((item) => item.type === 'BALLOON')
            .map((item) => `${item.text}:${item.writingDirection}`)
            .join(',')}
        </span>
        {editingKey && (
          <button type="button" onClick={() => onBalloonTextDone(editingKey, '行こう')}>
            文字を入れる
          </button>
        )}
        {pasting && (
          <button type="button" onClick={() => onPaste?.({ point: { x: 1500, y: 700 } })}>
            何も無い所に貼る
          </button>
        )}
        {pasting && firstBalloon?.key && (
          <button type="button" onClick={() => onPaste?.({ balloonKey: firstBalloon.key! })}>
            吹き出しに貼る
          </button>
        )}
        {splitMode && (
          <button type="button" onClick={() => onSplit({ x: 1000, y: 700 }, { x: 2000, y: 700 })}>
            右のページを横に区切る
          </button>
        )}
      </div>
    )
  },
}))

function spread(id: number): MangaSpread {
  return { id, pages: [{ id: id * 10 + 1, items: [] }, { id: id * 10 + 2, items: [] }] }
}

const manga: MangaDetail = {
  id: 7,
  title: '最初の漫画',
  updatedAt: '2026-11-16T00:00:00Z',
  board: { id: 3, title: 'ボード', stories: [{ id: 2, title: '始まりの話' }] },
  episodes: [{ id: 4, spreads: [spread(1), spread(2)] }],
}

const board: BoardDetail = {
  id: 3,
  title: 'ボード',
  concept: '季節が進む話',
  orientation: 'LANDSCAPE',
  mangaCount: 2,
  updatedAt: '2026-12-11T00:00:00Z',
  stories: [
    {
      id: 2,
      title: '始まりの話',
      summary: 'あらすじ',
      writingDirection: 'VERTICAL',
      dialogues: [{ id: 1, talkerName: 'A', line: 'こんにちは' }],
    },
  ],
  memos: [
    { id: 8, title: '世界観', content: '手紙は青い封筒', writingDirection: 'horizontal', side: 'A', storyId: 2, lineNo: 2 },
  ],
}

function CurrentLocation() {
  const location = useLocation()
  return <p data-testid="location">{location.pathname + location.search}</p>
}

function renderPage(url = '/CreateMangaPage?mangaId=7') {
  render(
    <StrictMode>
      <MemoryRouter initialEntries={[url]}>
        <Routes>
          <Route path="/CreateMangaPage" element={<><CreateMangaPage /><CurrentLocation /></>} />
          <Route path="*" element={<CurrentLocation />} />
        </Routes>
      </MemoryRouter>
    </StrictMode>
  )
}

describe('CreateMangaPage', () => {
  beforeEach(() => {
    localStorage.setItem('loginUser', JSON.stringify({ id: 1, username: 'tester' }))
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({ items: [] }))))
    vi.mocked(mangaApi.getManga).mockResolvedValue(manga)
    vi.mocked(mangaApi.saveSpreadItems).mockImplementation(async (spreadId) => spread(spreadId))
    vi.mocked(mangaApi.addSpread).mockResolvedValue(spread(3))
    vi.mocked(mangaApi.deleteSpread).mockResolvedValue()
    vi.mocked(folderApi.listFolders).mockResolvedValue([{ id: 1, name: '人物' }])
    vi.mocked(folderApi.listMaterials).mockResolvedValue([
      { id: 10, folderId: 1, fileName: '正面.png', url: '/uploads/materials/1/front.png' },
    ])
    vi.mocked(boardApi.getBoard).mockResolvedValue(board)
    Element.prototype.scrollIntoView = vi.fn()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.resetAllMocks()
    localStorage.clear()
    sessionStorage.clear()
  })

  test('漫画を読み込み、タイトル・ストーリー・1つ目の見開き・素材を出す', async () => {
    renderPage()

    expect(await screen.findByText('見開き 1')).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: '漫画のタイトル' })).toHaveValue('最初の漫画')
    expect(screen.getByRole('button', { name: '始まりの話' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '1–2 ページ' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '3–4 ページ' })).toBeInTheDocument()
    expect(await screen.findByAltText('正面.png')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '保存' })).toBeDisabled()
  })

  test('漫画が選ばれていないときは、一覧へ戻る道を出す', () => {
    renderPage('/CreateMangaPage')

    expect(screen.getByText('開く漫画が選ばれていません。')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '漫画の一覧へ' })).toHaveAttribute('href', '/MangaListPage')
  })

  test('原稿の下に白紙ボードを出し、中央にストーリーの流れ（あらすじ・セリフ）、横の枠にアイデア帳を出す', async () => {
    renderPage()

    const section = await screen.findByRole('region', { name: '白紙ボード' })
    expect(within(section).getByRole('textbox', { name: 'ボードの名前' })).toHaveValue('ボード')
    expect(within(section).getByRole('textbox', { name: '構想' })).toHaveValue('季節が進む話')
    expect(within(section).getByRole('heading', { name: '始まりの話' })).toBeInTheDocument()
    expect(within(section).getByText('こんにちは')).toBeInTheDocument()
    expect(within(section).getByRole('article', { name: '世界観' })).toHaveTextContent('青い封筒')
    // セリフの行の上（横長）は置いてあるので空いた枠にならず、下は空いた枠
    expect(within(section).queryByRole('button', { name: '『始まりの話』の1つ目のセリフの上の枠にアイデア帳を置く' })).not.toBeInTheDocument()
    expect(within(section).getByRole('button', { name: '『始まりの話』の1つ目のセリフの下の枠にアイデア帳を置く' })).toBeInTheDocument()
    expect(within(section).getByRole('button', { name: '＋ ストーリーをつなげる' })).toBeInTheDocument()
    expect(within(section).getByText('このボードは 2本の漫画で使っています')).toBeInTheDocument()
  })

  test('白紙ボードのセリフの行を押して選び、原稿の何も無い所を押すと、その文の吹き出しができる。吹き出しを押すと改行して後ろに足す', async () => {
    renderPage()
    const section = await screen.findByRole('region', { name: '白紙ボード' })
    const line = within(section).getByRole('button', { name: 'このセリフを吹き出しに使う：こんにちは' })

    await userEvent.click(line)
    // 人物名（A）は入れず、セリフだけを選ぶ
    expect(line).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('status', { name: '吹き出しに貼る文' })).toHaveTextContent('選んだ文：『こんにちは』')

    await userEvent.click(screen.getByRole('button', { name: '何も無い所に貼る' }))
    expect(screen.getByTestId('balloons')).toHaveTextContent('こんにちは:VERTICAL')
    // 貼ったら、選んだ状態は解ける
    expect(screen.queryByRole('status', { name: '吹き出しに貼る文' })).not.toBeInTheDocument()
    expect(line).toHaveAttribute('aria-pressed', 'false')

    await userEvent.click(line)
    await userEvent.click(screen.getByRole('button', { name: '吹き出しに貼る' }))
    expect(screen.getByTestId('balloons').textContent).toBe('こんにちは\nこんにちは:VERTICAL')

    // ほかの編集と同じく、元に戻せる
    await userEvent.keyboard('{Control>}z{/Control}')
    expect(screen.getByTestId('balloons').textContent).toBe('こんにちは:VERTICAL')
  })

  test('選んだ文は、Esc か帯の「やめる」でやめられる', async () => {
    renderPage()
    const section = await screen.findByRole('region', { name: '白紙ボード' })
    const line = within(section).getByRole('button', { name: 'このセリフを吹き出しに使う：こんにちは' })

    await userEvent.click(line)
    await userEvent.keyboard('{Escape}')
    expect(screen.queryByRole('status', { name: '吹き出しに貼る文' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: '何も無い所に貼る' })).not.toBeInTheDocument()

    await userEvent.click(line)
    await userEvent.click(screen.getByRole('button', { name: '× やめる' }))
    expect(screen.queryByRole('status', { name: '吹き出しに貼る文' })).not.toBeInTheDocument()
  })

  test('アイデア帳の文字をなぞると「吹き出しに使う」が出て、押すとなぞった文字を選ぶ', async () => {
    renderPage()
    const section = await screen.findByRole('region', { name: '白紙ボード' })
    const content = within(section).getByText('手紙は青い封筒')
    // jsdom は文字の位置を測れないので、決まった値を返す（ほかのテストに残さないよう、最後に戻す）
    const original = Range.prototype.getBoundingClientRect
    Range.prototype.getBoundingClientRect = () => ({ left: 10, top: 10, bottom: 30, right: 100, width: 90, height: 20, x: 10, y: 10, toJSON: () => ({}) })

    const range = document.createRange()
    range.setStart(content.firstChild!, 3)
    range.setEnd(content.firstChild!, 7)
    window.getSelection()!.removeAllRanges()
    window.getSelection()!.addRange(range)
    document.dispatchEvent(new MouseEvent('mouseup'))

    await userEvent.click(await screen.findByRole('button', { name: '吹き出しに使う' }))
    expect(screen.getByRole('status', { name: '吹き出しに貼る文' })).toHaveTextContent('選んだ文：『青い封筒』')
    Range.prototype.getBoundingClientRect = original
  })

  test('文を選んでいる間に区切るモードにすると、貼るモードはやめる', async () => {
    renderPage()
    const section = await screen.findByRole('region', { name: '白紙ボード' })
    // 区切るには枠が要る
    await userEvent.click(await screen.findByRole('button', { name: '基本枠を置く' }))
    await userEvent.click(within(section).getByRole('button', { name: 'このセリフを吹き出しに使う：こんにちは' }))
    expect(screen.getByRole('status', { name: '吹き出しに貼る文' })).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: '区切る' }))
    expect(screen.queryByRole('status', { name: '吹き出しに貼る文' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: '何も無い所に貼る' })).not.toBeInTheDocument()
  })

  test('ヘッダーのストーリーを押すと、白紙ボードのその題へ移って光らせる', async () => {
    renderPage()
    await screen.findByRole('region', { name: '白紙ボード' })

    await userEvent.click(screen.getByRole('button', { name: '始まりの話' }))

    const title = document.getElementById('board-item-STORY-2')!
    expect(title.scrollIntoView).toHaveBeenCalled()
    expect(title).toHaveClass('is-highlighted')
  })

  test('アイデア帳を外すと、置き場所を送り直す。漫画が使うボードの最後のストーリーは外せない', async () => {
    vi.mocked(boardApi.replaceBoardItems).mockResolvedValue({ ...board, memos: [] })
    renderPage()
    await screen.findByRole('region', { name: '白紙ボード' })

    await userEvent.click(screen.getByRole('button', { name: '『世界観』のその他の操作' }))
    await userEvent.click(screen.getByRole('menuitem', { name: 'ボードから外す' }))

    expect(boardApi.replaceBoardItems).toHaveBeenCalledWith(3, { stories: [2], memos: [] })
    await waitFor(() => expect(screen.queryByRole('article', { name: '世界観' })).not.toBeInTheDocument())
    await userEvent.click(screen.getByRole('button', { name: '『始まりの話』のその他の操作' }))
    expect(screen.getByRole('menuitem', { name: 'ボードから外す' })).toBeDisabled()
  })

  test('空いた枠の「ここに置く」から、アイデア帳をその枠に置く', async () => {
    vi.mocked(memoApi.listMemos).mockResolvedValue([
      { id: 8, title: '世界観', content: '', updatedAt: '2026-12-10T00:00:00Z' },
      { id: 9, title: '資料', content: '', updatedAt: '2026-12-11T00:00:00Z' },
    ] as never)
    vi.mocked(boardApi.replaceBoardItems).mockResolvedValue(board)
    renderPage()
    const section = await screen.findByRole('region', { name: '白紙ボード' })

    await userEvent.click(within(section).getByRole('button', { name: '『始まりの話』のあらすじの下の枠にアイデア帳を置く' }))
    const dialog = await screen.findByRole('dialog', { name: 'アイデア帳を置く' })
    expect(within(dialog).getByText('✓ 置いています')).toBeInTheDocument()
    await userEvent.click(within(dialog).getByRole('button', { name: 'ここに置く' }))

    expect(boardApi.replaceBoardItems).toHaveBeenCalledWith(3, {
      stories: [2],
      memos: [
        { id: 8, side: 'A', storyId: 2, lineNo: 2 },
        { id: 9, side: 'B', storyId: 2, lineNo: 1 },
      ],
    })
  })

  test('横にアイデア帳があるストーリーを外すときは、確かめてから一緒に外す', async () => {
    const second = { ...board.stories[0], id: 5, title: '次の話' }
    vi.mocked(boardApi.getBoard).mockResolvedValue({ ...board, stories: [board.stories[0], second] })
    vi.mocked(boardApi.replaceBoardItems).mockResolvedValue({ ...board, stories: [second], memos: [] })
    renderPage()
    await screen.findByRole('region', { name: '白紙ボード' })

    await userEvent.click(screen.getByRole('button', { name: '『始まりの話』のその他の操作' }))
    await userEvent.click(screen.getByRole('menuitem', { name: 'ボードから外す' }))
    const dialog = await screen.findByRole('dialog', { name: 'ストーリーを外す' })
    expect(dialog).toHaveTextContent('横に置いたアイデア帳 1個も外れます')
    expect(boardApi.replaceBoardItems).not.toHaveBeenCalled()
    await userEvent.click(within(dialog).getByRole('button', { name: 'ボードから外す' }))

    expect(boardApi.replaceBoardItems).toHaveBeenCalledWith(3, { stories: [5], memos: [] })
  })

  test('ボードの窓を開いているあいだは、⌘Z などのキーを原稿の操作にしない', async () => {
    vi.mocked(memoApi.listMemos).mockResolvedValue([])
    renderPage()
    await userEvent.click(await screen.findByRole('button', { name: '素材を落とす' }))
    expect(screen.getByTestId('item-count')).toHaveTextContent('1')

    await userEvent.click(screen.getByRole('button', { name: '『始まりの話』のあらすじの下の枠にアイデア帳を置く' }))
    await screen.findByRole('dialog', { name: 'アイデア帳を置く' })
    await userEvent.keyboard('{Control>}z{/Control}')

    expect(screen.getByTestId('item-count')).toHaveTextContent('1')
  })

  test('ボードの名前を変えて欄を離れると、すぐ保存する', async () => {
    vi.mocked(boardApi.updateBoard).mockResolvedValue({ ...board, title: '新しい名前' })
    renderPage()
    const name = await screen.findByRole('textbox', { name: 'ボードの名前' })

    await userEvent.clear(name)
    await userEvent.type(name, '新しい名前{Enter}')

    expect(boardApi.updateBoard).toHaveBeenCalledWith(3, { title: '新しい名前', concept: '季節が進む話', orientation: 'LANDSCAPE' })
  })

  test('向きを縦長にすると保存し、枠が左右になり、ストーリーの並びの操作が「上へ・下へ」になる', async () => {
    vi.mocked(boardApi.updateBoard).mockResolvedValue({ ...board, orientation: 'PORTRAIT' })
    renderPage()
    const section = await screen.findByRole('region', { name: '白紙ボード' })
    expect(within(section).getByRole('button', { name: '横長' })).toHaveAttribute('aria-pressed', 'true')
    expect(section).toHaveClass('is-landscape')

    await userEvent.click(within(section).getByRole('button', { name: '縦長' }))

    expect(boardApi.updateBoard).toHaveBeenCalledWith(3, { title: 'ボード', concept: '季節が進む話', orientation: 'PORTRAIT' })
    await waitFor(() => expect(section).toHaveClass('is-portrait'))
    expect(within(section).getByRole('button', { name: '『始まりの話』の1つ目のセリフの右の枠にアイデア帳を置く' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: '『始まりの話』のその他の操作' }))
    expect(screen.getByRole('menuitem', { name: '上へ' })).toBeInTheDocument()
  })

  test('名前の保存が返ってきても、書きかけの構想は消えない', async () => {
    let finish: (value: BoardDetail) => void = () => {}
    vi.mocked(boardApi.updateBoard).mockReturnValue(new Promise((resolve) => (finish = resolve)))
    renderPage()
    const name = await screen.findByRole('textbox', { name: 'ボードの名前' })
    const concept = screen.getByRole('textbox', { name: '構想' })

    await userEvent.clear(name)
    await userEvent.type(name, '新しい名前')
    await userEvent.click(concept)
    await userEvent.type(concept, '。駅の場面')
    finish({ ...board, title: '新しい名前' })

    await waitFor(() => expect(screen.getByRole('textbox', { name: 'ボードの名前' })).toHaveValue('新しい名前'))
    expect(screen.getByRole('textbox', { name: '構想' })).toHaveValue('季節が進む話。駅の場面')
  })

  test('ボードを読めなかったときは、知らせを出す', async () => {
    vi.mocked(boardApi.getBoard).mockRejectedValue(new Error('network'))
    renderPage()

    expect(await screen.findByText('白紙ボードを読み込めませんでした。')).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: '白紙ボード' })).not.toBeInTheDocument()
  })

  test('素材を置くと「保存していない」になり、保存では変えた見開きだけを送る', async () => {
    renderPage()

    await userEvent.click(await screen.findByRole('button', { name: '素材を落とす' }))
    expect(screen.getByText('保存していない変更があります')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: '保存' }))

    await waitFor(() => expect(mangaApi.saveSpreadItems).toHaveBeenCalledTimes(1))
    const [spreadId, body] = vi.mocked(mangaApi.saveSpreadItems).mock.calls[0]
    expect(spreadId).toBe(1)
    expect(body.pages[0].items[0]).toMatchObject({ type: 'IMAGE', materialId: 10, x: 200, y: 100 })
    expect(await screen.findByText('保存しました')).toBeInTheDocument()
    expect(screen.queryByText('保存していない変更があります')).not.toBeInTheDocument()
  })

  test('保存できなかったときは、知らせを出し、編集した内容を残す', async () => {
    vi.mocked(mangaApi.saveSpreadItems).mockRejectedValue(new Error('x'))
    renderPage()

    await userEvent.click(await screen.findByRole('button', { name: '素材を落とす' }))
    await userEvent.click(screen.getByRole('button', { name: '保存' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('保存できませんでした。')
    expect(screen.getByTestId('item-count')).toHaveTextContent('1')
    expect(screen.getByText('保存していない変更があります')).toBeInTheDocument()
  })

  test('⌘Z（Ctrl+Z）で、置いた素材を元に戻す', async () => {
    renderPage()

    await userEvent.click(await screen.findByRole('button', { name: '素材を落とす' }))
    expect(screen.getByTestId('item-count')).toHaveTextContent('1')

    await userEvent.keyboard('{Control>}z{/Control}')

    expect(screen.getByTestId('item-count')).toHaveTextContent('0')
  })

  test('編集アイコンの欄：名前で押せて、使えないときは押せない。「元に戻す」で置いた素材を戻す', async () => {
    renderPage()

    const tools = await screen.findByRole('group', { name: '編集の道具' })
    const undo = within(tools).getByRole('button', { name: '元に戻す' })
    expect(undo).toBeDisabled()
    expect(within(tools).getByRole('button', { name: '選んだ物を削除' })).toBeDisabled()

    await userEvent.click(screen.getByRole('button', { name: '素材を落とす' }))
    expect(undo).toBeEnabled()

    await userEvent.click(undo)

    expect(screen.getByTestId('item-count')).toHaveTextContent('0')
  })

  test('「基本枠を置く」で、枠の無いページに基本枠を置く。置いたら押せなくなる', async () => {
    renderPage()

    const button = await screen.findByRole('button', { name: '基本枠を置く' })
    expect(screen.getByRole('button', { name: '枠から出す' })).toBeDisabled()

    await userEvent.click(button)

    expect(screen.getByTestId('frame-count')).toHaveTextContent('2')
    expect(button).toBeDisabled()
    expect(screen.getByText('保存していない変更があります')).toBeInTheDocument()
  })

  test('「区切る」を押すと区切るモードになり、線で枠が分かれる。Esc で終わる', async () => {
    renderPage()

    const split = await screen.findByRole('button', { name: '区切る' })
    expect(split).toBeDisabled()
    await userEvent.click(screen.getByRole('button', { name: '基本枠を置く' }))

    await userEvent.click(split)
    expect(split).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('spinbutton', { name: '左右の隙間' })).toHaveValue(16)
    expect(screen.getByRole('spinbutton', { name: '上下の隙間' })).toHaveValue(32)

    await userEvent.click(screen.getByRole('button', { name: '右のページを横に区切る' }))
    expect(screen.getByTestId('frame-count')).toHaveTextContent('3')

    await userEvent.keyboard('{Escape}')
    expect(split).toHaveAttribute('aria-pressed', 'false')
    expect(screen.queryByRole('spinbutton', { name: '左右の隙間' })).not.toBeInTheDocument()
  })

  test('見開きを足すと、両ページに基本枠を置いて保存しておく', async () => {
    renderPage()

    await userEvent.click(await screen.findByRole('button', { name: /見開きを追加/ }))

    await waitFor(() => expect(mangaApi.saveSpreadItems).toHaveBeenCalledTimes(1))
    const [spreadId, body] = vi.mocked(mangaApi.saveSpreadItems).mock.calls[0]
    expect(spreadId).toBe(3)
    expect(body.pages.map((page) => page.items.map((item) => item.type))).toEqual([['FRAME'], ['FRAME']])
  })

  test('見開きを追加すると、新しい見開きを表示する', async () => {
    renderPage()

    await userEvent.click(await screen.findByRole('button', { name: /見開きを追加/ }))

    expect(mangaApi.addSpread).toHaveBeenCalledWith(4)
    expect(await screen.findByText('見開き 3')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '5–6 ページ' })).toBeInTheDocument()
  })

  test('見開きの削除は、確かめてから行う', async () => {
    renderPage()

    await userEvent.click(await screen.findByRole('button', { name: '3–4 ページのその他の操作' }))
    await userEvent.click(screen.getByRole('menuitem', { name: 'この見開きを削除' }))
    const dialog = screen.getByRole('dialog')
    expect(dialog).toHaveTextContent('3–4 ページを、置いた物ごと削除します。')
    expect(mangaApi.deleteSpread).not.toHaveBeenCalled()

    await userEvent.click(within(dialog).getByRole('button', { name: '削除' }))

    expect(mangaApi.deleteSpread).toHaveBeenCalledWith(2)
    await waitFor(() => expect(screen.queryByRole('button', { name: '3–4 ページ' })).not.toBeInTheDocument())
  })

  test('ログインの期限が切れたら、書きかけを残し、ログイン画面で続きから戻せると知らせる', async () => {
    renderPage()
    await userEvent.click(await screen.findByRole('button', { name: '素材を落とす' }))

    // 画面の外で、どこかの API が 401 を受けたときと同じ流れにする
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('', { status: 401 })))
    await apiFetch('/api/mangas/7')

    expect(takeLoginMessage()).toBe('SESSION_EXPIRED_DRAFT_KEPT')
    expect(localStorage.getItem('mangaDraft:1:7')).not.toBeNull()
  })

  test('開き直すと書きかけを戻し、「戻さずに捨てる」でサーバーの内容に戻す', async () => {
    localStorage.setItem(
      'mangaDraft:1:7',
      JSON.stringify({
        savedAt: '2026-11-16T00:00:00Z',
        spreads: [
          {
            spreadId: 1,
            pages: [
              { pageId: 11, items: [{ type: 'IMAGE', materialId: 10, x: 1, y: 1, width: 10, height: 10, zIndex: 1 }] },
              { pageId: 12, items: [] },
            ],
          },
        ],
      })
    )
    renderPage()

    expect(await screen.findByText(/前回保存していなかった変更を戻しました/)).toBeInTheDocument()
    expect(screen.getByTestId('item-count')).toHaveTextContent('1')

    await userEvent.click(screen.getByRole('button', { name: '戻さずに捨てる' }))

    expect(screen.getByTestId('item-count')).toHaveTextContent('0')
    expect(localStorage.getItem('mangaDraft:1:7')).toBeNull()
  })

  test('ストーリーを選んで開かれたら、漫画を作って漫画の URL に置き換える', async () => {
    vi.mocked(mangaApi.createManga).mockResolvedValue(manga)
    renderPage('/CreateMangaPage?storyId=2')

    await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent('/CreateMangaPage?mangaId=7'))
    // 開発中の StrictMode で effect が2回動いても、作るのは1つだけ
    expect(mangaApi.createManga).toHaveBeenCalledTimes(1)
    expect(mangaApi.createManga).toHaveBeenCalledWith({ storyId: 2 })
    expect(await screen.findByText('見開き 1')).toBeInTheDocument()
    // 作った漫画の見開き（2つ）に、基本枠を1回ずつ置いて保存している
    expect(vi.mocked(mangaApi.saveSpreadItems).mock.calls.map(([id]) => id).sort()).toEqual([1, 2])
  })

  test('「吹き出しを追加」で、右のページの真ん中の枠に縦書きの吹き出しを置き、文字を入れ、横書きに切り替えられる', async () => {
    renderPage()

    await userEvent.click(await screen.findByRole('button', { name: '基本枠を置く' }))
    const toggle = screen.getByRole('button', { name: '縦書き・横書きを切り替える' })
    expect(toggle).toBeDisabled()

    await userEvent.click(screen.getByRole('button', { name: '吹き出しを追加' }))
    await userEvent.click(screen.getByRole('button', { name: '文字を入れる' }))
    // 吹き出しは右のページの基本枠に入っている（ページに直接ある物は、2つの基本枠だけ）
    expect(screen.getByTestId('item-count')).toHaveTextContent('2')
    expect(screen.getByTestId('balloons')).toHaveTextContent('行こう:VERTICAL')
    expect(screen.getByRole('button', { name: '枠から出す' })).toBeEnabled()

    await userEvent.click(toggle)
    expect(screen.getByTestId('balloons')).toHaveTextContent('行こう:HORIZONTAL')
  })

  test('重ね順のボタンと近道（⌘[・⌘⇧]）で、選んだ物を上下に動かせる。端では押せない', async () => {
    renderPage()

    const front = await screen.findByRole('button', { name: /^最前面へ/ })
    expect(front).toBeDisabled()
    await userEvent.click(screen.getByRole('button', { name: '素材を落とす' }))
    await userEvent.click(screen.getByRole('button', { name: '吹き出しを追加' }))
    await userEvent.click(screen.getByRole('button', { name: '文字を入れる' }))
    expect(screen.getByTestId('order')).toHaveTextContent('IMAGE,BALLOON')

    // 置いたばかりの吹き出しは、いちばん上
    expect(front).toBeDisabled()
    await userEvent.click(screen.getByRole('button', { name: /^背面へ/ }))
    expect(screen.getByTestId('order')).toHaveTextContent('BALLOON,IMAGE')
    expect(screen.getByRole('button', { name: /^最背面へ/ })).toBeDisabled()

    await userEvent.keyboard('{Meta>}{Shift>}}{/Shift}{/Meta}')
    expect(screen.getByTestId('order')).toHaveTextContent('IMAGE,BALLOON')
    await userEvent.keyboard('{Meta>}[[{/Meta}')
    expect(screen.getByTestId('order')).toHaveTextContent('BALLOON,IMAGE')
  })

  test('「見開きを書き出す（PNG）」で、表示中の見開きを「タイトル_ページ.png」で保存させる。撮れないときは知らせる', async () => {
    const png = new Blob(['png'], { type: 'image/png' })
    exportPng.mockResolvedValueOnce(png).mockRejectedValueOnce(new ExportError('EDITOR_EXPORT_NOT_READY'))
    renderPage()
    await screen.findByText('見開き 1')
    await userEvent.click(screen.getByRole('button', { name: '3–4 ページ' }))

    await userEvent.click(screen.getByRole('button', { name: '見開きを書き出す（PNG）' }))
    expect(downloadBlob).toHaveBeenCalledWith(png, '最初の漫画_3-4.png')

    await userEvent.click(screen.getByRole('button', { name: '見開きを書き出す（PNG）' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('まだ表示されていない素材の絵があります。')
    expect(downloadBlob).toHaveBeenCalledTimes(1)
  })
})
