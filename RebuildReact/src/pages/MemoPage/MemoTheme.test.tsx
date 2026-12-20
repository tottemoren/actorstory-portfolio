import '@testing-library/jest-dom/vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import MemoPage from './MemoPage'
import * as memoApi from '../../api/memos'
import * as memoThemeApi from '../../api/memoThemes'
import { ApiError } from '../../api/http'
import type { Memo } from '../../types/Memo'
import type { MemoTheme } from '../../types/MemoTheme'

vi.mock('../../utils/redirect', () => ({ goToLogin: vi.fn() }))
vi.mock('../../api/memos')
vi.mock('../../api/memoThemes')

const fixed: MemoTheme[] = [
  { id: 1, code: 'WORLD', name: '世界観', memoCount: 0 },
  { id: 2, code: 'DIALOGUE', name: 'セリフ', memoCount: 0 },
  { id: 3, code: 'CHARACTER', name: 'キャラ設定', memoCount: 1 },
  { id: 4, code: 'IDEA', name: 'アイデア', memoCount: 0 },
  { id: 5, code: 'REFERENCE', name: '資料', memoCount: 0 },
  { id: 6, code: 'PROGRESS', name: '進捗', memoCount: 0 },
  { id: 7, code: 'PLOT', name: 'プロット', memoCount: 0 },
]
const scraps: MemoTheme = { id: 20, code: null, name: '没ネタ', memoCount: 1 }

const grandpa: Memo = {
  id: 1, title: '灯台守の祖父', content: '毎朝4時に階段を上る', writingDirection: 'horizontal',
  theme: { id: 3, code: 'CHARACTER', name: 'キャラ設定' },
}
const clock: Memo = {
  id: 2, title: '時計台の話', content: '時計台が動き出す', writingDirection: 'horizontal',
  theme: { id: 20, code: null, name: '没ネタ' },
}

function renderPage() {
  render(
    <MemoryRouter>
      <MemoPage />
    </MemoryRouter>
  )
}

async function openMemo(title: string) {
  const user = userEvent.setup()
  await user.click(await screen.findByRole('button', { name: new RegExp(`^${title}`) }))
  return user
}

describe('アイデア帳のテーマ', () => {
  beforeEach(() => {
    vi.mocked(memoApi.listMemos).mockResolvedValue([grandpa, clock])
    vi.mocked(memoThemeApi.listMemoThemes).mockResolvedValue([...fixed, scraps])
  })

  afterEach(() => {
    vi.resetAllMocks()
    sessionStorage.clear()
  })

  test('欄のテーマに今のテーマが出て、なし・最初からある7つ・自分のテーマ・「足す・直す」から選べる', async () => {
    renderPage()
    await openMemo('灯台守の祖父')
    const select = await screen.findByRole('combobox', { name: '灯台守の祖父のテーマ' })

    await waitFor(() => expect(select).toHaveDisplayValue('キャラ設定'))
    const options = within(select).getAllByRole('option').map((option) => option.textContent)
    expect(options).toEqual(['なし', '世界観', 'セリフ', 'キャラ設定', 'アイデア', '資料', '進捗', 'プロット', '没ネタ', 'テーマを足す・直す…'])
  })

  test('テーマを変えて保存すると、themeId を送る。「なし」にすると null を送る', async () => {
    vi.mocked(memoApi.updateMemo).mockImplementation(async (id, input) => ({
      ...grandpa, id, ...input, theme: input.themeId === null ? null : { id: 20, code: null, name: '没ネタ' },
    }))
    renderPage()
    const user = await openMemo('灯台守の祖父')
    const select = await screen.findByRole('combobox', { name: '灯台守の祖父のテーマ' })

    await user.selectOptions(select, '没ネタ')
    expect(screen.getByText('まだ保存していません')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: '保存' }))
    expect(memoApi.updateMemo).toHaveBeenCalledWith(1, expect.objectContaining({ themeId: 20 }))

    await user.selectOptions(select, 'なし')
    await user.click(screen.getByRole('button', { name: '保存' }))
    expect(memoApi.updateMemo).toHaveBeenLastCalledWith(1, expect.objectContaining({ themeId: null }))
  })

  test('「テーマを足す・直す…」を選ぶと、テーマは変えずに窓を開く。足すと、選ぶ所にも増える', async () => {
    vi.mocked(memoThemeApi.createMemoTheme).mockResolvedValue({ id: 21, code: null, name: '取材メモ', memoCount: 0 })
    renderPage()
    const user = await openMemo('灯台守の祖父')
    const select = await screen.findByRole('combobox', { name: '灯台守の祖父のテーマ' })
    await waitFor(() => expect(select).toHaveDisplayValue('キャラ設定'))

    await user.selectOptions(select, 'テーマを足す・直す…')
    const dialog = await screen.findByRole('dialog', { name: 'テーマを足す・直す' })
    expect(select).toHaveDisplayValue('キャラ設定')
    expect(dialog).toHaveTextContent('最初からある7つ（世界観・セリフ・キャラ設定・アイデア・資料・進捗・プロット）は、変えたり消したりできません。')
    expect(await within(dialog).findByText('没ネタ')).toBeInTheDocument()
    expect(within(dialog).getByText('1件')).toBeInTheDocument()

    await user.type(within(dialog).getByRole('textbox', { name: '新しいテーマの名前（20文字まで）' }), ' 取材メモ ')
    await user.click(within(dialog).getByRole('button', { name: '足す' }))

    expect(memoThemeApi.createMemoTheme).toHaveBeenCalledWith('取材メモ')
    expect(await within(dialog).findByText('取材メモ')).toBeInTheDocument()
    expect(within(select).getByRole('option', { name: '取材メモ' })).toBeInTheDocument()
  })

  test('空・21文字以上の名前は送らずに知らせ、同じ名前はサーバーの答えを知らせる', async () => {
    vi.mocked(memoThemeApi.createMemoTheme).mockRejectedValue(new ApiError('THEME_NAME_TAKEN', 409))
    renderPage()
    const user = await openMemo('灯台守の祖父')
    await user.selectOptions(await screen.findByRole('combobox', { name: '灯台守の祖父のテーマ' }), 'テーマを足す・直す…')
    const dialog = await screen.findByRole('dialog')
    const input = await within(dialog).findByRole('textbox', { name: '新しいテーマの名前（20文字まで）' })

    await user.click(within(dialog).getByRole('button', { name: '足す' }))
    expect(within(dialog).getByRole('alert')).toHaveTextContent('テーマの名前を入れてください。')
    await user.type(input, 'あ'.repeat(21))
    await user.click(within(dialog).getByRole('button', { name: '足す' }))
    expect(within(dialog).getByRole('alert')).toHaveTextContent('テーマの名前は20文字までです。')
    expect(memoThemeApi.createMemoTheme).not.toHaveBeenCalled()

    await user.clear(input)
    await user.type(input, 'せりふ')
    await user.click(within(dialog).getByRole('button', { name: '足す' }))
    expect(await within(dialog).findByText('同じ名前のテーマがあります。ほかの名前にしてください。')).toBeInTheDocument()
  })

  test('名前を変えると、選ぶ所の名前も変わる', async () => {
    vi.mocked(memoThemeApi.renameMemoTheme).mockResolvedValue({ ...scraps, name: 'ボツ案' })
    renderPage()
    const user = await openMemo('時計台の話')
    const select = await screen.findByRole('combobox', { name: '時計台の話のテーマ' })
    await user.selectOptions(select, 'テーマを足す・直す…')
    const dialog = await screen.findByRole('dialog')

    await user.click(await within(dialog).findByRole('button', { name: 'テーマ『没ネタ』の名前を変える' }))
    const input = within(dialog).getByRole('textbox', { name: 'テーマ『没ネタ』の新しい名前' })
    await user.clear(input)
    await user.type(input, 'ボツ案')
    await user.click(within(dialog).getByRole('button', { name: '保存' }))

    expect(memoThemeApi.renameMemoTheme).toHaveBeenCalledWith(20, 'ボツ案')
    expect(await within(dialog).findByText('ボツ案')).toBeInTheDocument()
    expect(select).toHaveDisplayValue('ボツ案')
  })

  test('消す前に、そのテーマのアイデア帳の数を出す。消すと、開いている欄は「なし」になり、保存していない変更にはならない', async () => {
    vi.mocked(memoThemeApi.deleteMemoTheme).mockResolvedValue()
    renderPage()
    const user = await openMemo('時計台の話')
    const select = await screen.findByRole('combobox', { name: '時計台の話のテーマ' })
    await waitFor(() => expect(select).toHaveDisplayValue('没ネタ'))
    await user.selectOptions(select, 'テーマを足す・直す…')
    const dialog = await screen.findByRole('dialog')

    await user.click(await within(dialog).findByRole('button', { name: 'テーマ『没ネタ』を削除' }))
    expect(within(dialog).getByText('テーマ『没ネタ』を削除しますか？ このテーマのアイデア帳（1件）は「なし」になります。アイデア帳は消えません。')).toBeInTheDocument()
    expect(memoThemeApi.deleteMemoTheme).not.toHaveBeenCalled()
    await user.click(within(within(dialog).getByRole('alertdialog')).getByRole('button', { name: '削除' }))

    expect(memoThemeApi.deleteMemoTheme).toHaveBeenCalledWith(20)
    expect(await within(dialog).findByText('まだ自分で足したテーマはありません。')).toBeInTheDocument()
    expect(select).toHaveDisplayValue('なし')
    expect(screen.queryByText('まだ保存していません')).not.toBeInTheDocument()
  })

  test('書きかけのテーマが、ほかの所で消されていたら「なし」にし、保存で消えたテーマを送らない', async () => {
    vi.mocked(memoThemeApi.listMemoThemes).mockResolvedValue(fixed)
    vi.mocked(memoApi.listMemos).mockResolvedValue([grandpa])
    vi.mocked(memoApi.updateMemo).mockResolvedValue({ ...grandpa, theme: null })
    const fields = { title: '時計台の話', content: '時計台が動き出す', writingDirection: 'horizontal', themeId: 20 }
    sessionStorage.setItem('memoDraft', JSON.stringify({ slots: [{ ...fields, id: 1, saved: fields }] }))
    renderPage()
    const select = await screen.findByRole('combobox', { name: '時計台の話のテーマ' })

    await waitFor(() => expect(select).toHaveDisplayValue('なし'))
    await userEvent.setup().click(screen.getByRole('button', { name: '保存' }))
    expect(memoApi.updateMemo).toHaveBeenCalledWith(1, expect.objectContaining({ themeId: null }))
  })

  test('テーマを読めなくても、アイデア帳の今のテーマは出す', async () => {
    vi.mocked(memoThemeApi.listMemoThemes).mockRejectedValue(new ApiError('NETWORK_ERROR', 0))
    renderPage()
    await openMemo('灯台守の祖父')

    expect(await screen.findByRole('combobox', { name: '灯台守の祖父のテーマ' })).toHaveDisplayValue('キャラ設定')
  })
})
