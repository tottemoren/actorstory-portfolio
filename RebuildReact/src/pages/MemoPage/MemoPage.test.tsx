import '@testing-library/jest-dom/vitest'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import MemoPage from './MemoPage'
import * as memoApi from '../../api/memos'
import * as memoThemeApi from '../../api/memoThemes'
import { ApiError } from '../../api/http'
import type { Memo } from '../../types/Memo'

vi.mock('../../utils/redirect', () => ({ goToLogin: vi.fn() }))
vi.mock('../../api/memos')
vi.mock('../../api/memoThemes')

const habit: Memo = { id: 1, title: '主人公の口ぐせ', content: 'まあ、なんとかなるでしょ', writingDirection: 'horizontal' }
const station: Memo = { id: 2, title: '雨の駅の場面', content: '終電を逃した二人', writingDirection: 'vertical' }
const harbor: Memo = { id: 3, title: '星の港の設定', content: '整備士は三交代', writingDirection: 'horizontal' }
const library: Memo = { id: 4, title: '図書室の見取り図', content: '入口の右に返却棚', writingDirection: 'horizontal' }

function renderPage() {
  render(
    <MemoryRouter>
      <MemoPage />
    </MemoryRouter>
  )
}

function card(title: string) {
  return within(screen.getByRole('complementary', { name: '作成済みのアイデア帳' })).getByRole('button', {
    name: new RegExp(`^${title}`),
  })
}

function column(name: string) {
  return screen.getByRole('region', { name })
}

// 一覧のカードを、指定した場所へドラッグして落とす
function dropCard(memo: Memo, target: Element) {
  const dataTransfer = {
    types: ['application/x-actorstory-memo'],
    getData: () => String(memo.id),
    setData: vi.fn(),
    dropEffect: 'none',
    effectAllowed: 'all',
  }
  fireEvent.dragStart(card(memo.title), { dataTransfer })
  fireEvent.dragOver(target, { dataTransfer })
  fireEvent.drop(target, { dataTransfer })
}

describe('MemoPage', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({ items: [] }))))
    vi.mocked(memoApi.listMemos).mockResolvedValue([habit, station, harbor, library])
    vi.mocked(memoThemeApi.listMemoThemes).mockResolvedValue([])
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.resetAllMocks()
    sessionStorage.clear()
  })

  test('一覧のカードを押すと真ん中に開き、もう一度押しても2つ目は開かない', async () => {
    renderPage()
    const user = userEvent.setup()
    await user.click(await screen.findByRole('button', { name: /^雨の駅の場面/ }))
    await user.click(card('雨の駅の場面'))

    expect(screen.getAllByRole('region', { name: '雨の駅の場面' })).toHaveLength(1)
    expect(screen.getByRole('textbox', { name: '雨の駅の場面の本文' })).toHaveValue('終電を逃した二人')
    // 縦書きのアイデア帳は、縦書きで開く
    expect(within(column('雨の駅の場面')).getByRole('button', { name: '縦書き' })).toHaveAttribute('aria-pressed', 'true')
    expect(card('雨の駅の場面')).toHaveTextContent('開いています')
  })

  test('空いている所へドラッグして開ける', async () => {
    renderPage()
    await screen.findByRole('button', { name: /^主人公の口ぐせ/ })
    dropCard(habit, screen.getByRole('button', { name: '＋ 新しいアイデア帳' }).parentElement!)

    expect(screen.getByRole('textbox', { name: '主人公の口ぐせのタイトル' })).toHaveValue('主人公の口ぐせ')
  })

  test('3つ開いているときに押すと、閉じてから開くよう知らせ、4つ目は開かない', async () => {
    renderPage()
    const user = userEvent.setup()
    await user.click(await screen.findByRole('button', { name: /^主人公の口ぐせ/ }))
    await user.click(card('雨の駅の場面'))
    await user.click(card('星の港の設定'))

    expect(screen.queryByRole('button', { name: '＋ 新しいアイデア帳' })).not.toBeInTheDocument()
    await user.click(card('図書室の見取り図'))

    expect(screen.getByText('同時に開けるのは3つまでです。欄を閉じてから開いてください。')).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: '図書室の見取り図' })).not.toBeInTheDocument()
  })

  test('欄に落とすと入れ替える。保存していない変更があれば先に確かめる', async () => {
    renderPage()
    const user = userEvent.setup()
    await user.click(await screen.findByRole('button', { name: /^主人公の口ぐせ/ }))
    await user.type(screen.getByRole('textbox', { name: '主人公の口ぐせの本文' }), '！')

    dropCard(harbor, column('主人公の口ぐせ'))
    const dialog = screen.getByRole('dialog')
    expect(dialog).toHaveTextContent('『主人公の口ぐせ』の変更は保存されていません。保存せずに入れ替えますか？')

    await user.click(within(dialog).getByRole('button', { name: '保存せずに入れ替える' }))
    expect(screen.queryByRole('region', { name: '主人公の口ぐせ' })).not.toBeInTheDocument()
    expect(column('星の港の設定')).toBeInTheDocument()
  })

  test('タイトルか本文が空のまま保存すると、その欄に理由を出して送らない', async () => {
    renderPage()
    const user = userEvent.setup()
    await user.click(await screen.findByRole('button', { name: '＋ 新しいアイデア帳' }))
    await user.type(screen.getByRole('textbox', { name: '新しいアイデア帳のタイトル' }), '題名だけ')
    await user.click(screen.getByRole('button', { name: '保存' }))

    expect(screen.getByRole('alert')).toHaveTextContent('タイトルと本文を入れてください。')
    expect(memoApi.createMemo).not.toHaveBeenCalled()
  })

  test('新しいアイデア帳を縦書きで保存すると、一覧に増え、続けて保存すると置き換えになる', async () => {
    const created: Memo = { id: 9, title: '題名', content: '本文', writingDirection: 'vertical' }
    vi.mocked(memoApi.createMemo).mockResolvedValue(created)
    vi.mocked(memoApi.updateMemo).mockResolvedValue({ ...created, content: '本文2' })
    renderPage()
    const user = userEvent.setup()
    await user.click(await screen.findByRole('button', { name: '＋ 新しいアイデア帳' }))
    await user.type(screen.getByRole('textbox', { name: '新しいアイデア帳のタイトル' }), '題名')
    await user.type(screen.getByRole('textbox', { name: '題名の本文' }), '本文')
    await user.click(screen.getByRole('button', { name: '縦書き' }))
    expect(screen.getByText('まだ保存していません')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: '保存' }))

    expect(memoApi.createMemo).toHaveBeenCalledWith({ title: '題名', content: '本文', writingDirection: 'vertical', themeId: null })
    expect(await screen.findByText('保存しました')).toBeInTheDocument()
    expect(card('題名')).toHaveTextContent('開いています')

    await user.type(screen.getByRole('textbox', { name: '題名の本文' }), '2')
    await user.click(screen.getByRole('button', { name: '保存' }))
    expect(memoApi.updateMemo).toHaveBeenCalledWith(9, { title: '題名', content: '本文2', writingDirection: 'vertical', themeId: null })
    expect(memoApi.createMemo).toHaveBeenCalledTimes(1)
  })

  test('保存に失敗したら、その欄に知らせ、書きかけは端末に残る', async () => {
    vi.mocked(memoApi.updateMemo).mockRejectedValue(new ApiError('VALIDATION_FAILED', 400))
    renderPage()
    const user = userEvent.setup()
    await user.click(await screen.findByRole('button', { name: /^主人公の口ぐせ/ }))
    await user.type(screen.getByRole('textbox', { name: '主人公の口ぐせの本文' }), '！')
    await user.click(screen.getByRole('button', { name: '保存' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('保存できませんでした。')
    const stored = JSON.parse(sessionStorage.getItem('memoDraft') ?? '{}')
    expect(stored.slots[0]).toMatchObject({ id: 1, content: 'まあ、なんとかなるでしょ！' })
  })

  test('開いていた欄と書きかけを、画面に戻ったときに戻す', async () => {
    sessionStorage.setItem('memoDraft', JSON.stringify({
      slots: [{
        id: 1,
        title: '主人公の口ぐせ',
        content: '書きかけ',
        writingDirection: 'horizontal',
        saved: { title: '主人公の口ぐせ', content: 'まあ、なんとかなるでしょ', writingDirection: 'horizontal' },
      }],
    }))
    renderPage()

    expect(screen.getByRole('textbox', { name: '主人公の口ぐせの本文' })).toHaveValue('書きかけ')
    expect(screen.getByText('まだ保存していません')).toBeInTheDocument()
    await screen.findByRole('button', { name: /^主人公の口ぐせ/ })
  })

  test('保存していない欄を閉じるときは確かめ、「やめる」なら閉じない', async () => {
    renderPage()
    const user = userEvent.setup()
    await user.click(await screen.findByRole('button', { name: /^主人公の口ぐせ/ }))
    await user.type(screen.getByRole('textbox', { name: '主人公の口ぐせの本文' }), '！')
    await user.click(screen.getByRole('button', { name: '主人公の口ぐせを閉じる' }))

    const dialog = screen.getByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: 'やめる' }))
    expect(column('主人公の口ぐせ')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: '主人公の口ぐせを閉じる' }))
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: '保存せずに閉じる' }))
    expect(screen.queryByRole('region', { name: '主人公の口ぐせ' })).not.toBeInTheDocument()
  })

  test('「…」→「削除」は確かめてから消し、開いていた欄も閉じる', async () => {
    vi.mocked(memoApi.deleteMemo).mockResolvedValue()
    vi.mocked(memoApi.getMemoUsage).mockResolvedValue({ boards: [{ id: 5, title: '口ぐせのボード' }] })
    renderPage()
    const user = userEvent.setup()
    await user.click(await screen.findByRole('button', { name: /^主人公の口ぐせ/ }))
    await user.click(screen.getByRole('button', { name: 'アイデア帳『主人公の口ぐせ』のその他の操作' }))
    await user.click(screen.getByRole('menuitem', { name: '削除' }))

    const dialog = screen.getByRole('dialog')
    expect(dialog).toHaveTextContent('『主人公の口ぐせ』を削除しますか？ 元に戻せません。')
    // 白紙ボードに並べていれば、消すと外れることも伝える（設計ルール F3）
    expect(await within(dialog).findByText('白紙ボード『口ぐせのボード』に並べています。消すと、ボードから外れます。')).toBeInTheDocument()
    expect(memoApi.deleteMemo).not.toHaveBeenCalled()
    await user.click(within(dialog).getByRole('button', { name: '削除' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(memoApi.deleteMemo).toHaveBeenCalledWith(1)
    expect(screen.queryByRole('region', { name: '主人公の口ぐせ' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^主人公の口ぐせ/ })).not.toBeInTheDocument()
  })

  test('ホームの「編集」から来たら（?memoId=）、そのアイデア帳を欄に開く', async () => {
    render(
      <MemoryRouter initialEntries={['/MemoPage?memoId=2']}>
        <MemoPage />
      </MemoryRouter>
    )

    expect(await screen.findByRole('region', { name: '雨の駅の場面' })).toBeInTheDocument()
  })

  test('欄がいっぱいのときに「編集」から来たら、欄は閉じずに「3つまで」と知らせる', async () => {
    const stored = (m: Memo) => ({ id: m.id, title: m.title, content: m.content, writingDirection: m.writingDirection,
      saved: { title: m.title, content: m.content, writingDirection: m.writingDirection } })
    sessionStorage.setItem('memoDraft', JSON.stringify({ slots: [stored(habit), stored(station), stored(harbor)] }))
    render(
      <MemoryRouter initialEntries={['/MemoPage?memoId=4']}>
        <MemoPage />
      </MemoryRouter>
    )

    expect(await screen.findByText('同時に開けるのは3つまでです。欄を閉じてから開いてください。')).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: '図書室の見取り図' })).not.toBeInTheDocument()
    expect(column('主人公の口ぐせ')).toBeInTheDocument()
  })

  test('「編集」から来たアイデア帳が無ければ、見つからないと知らせる', async () => {
    render(
      <MemoryRouter initialEntries={['/MemoPage?memoId=99']}>
        <MemoPage />
      </MemoryRouter>
    )

    expect(await screen.findByText('見つかりませんでした。消されたか、開けない物です。')).toBeInTheDocument()
  })
})
