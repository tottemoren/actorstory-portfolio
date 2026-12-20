import '@testing-library/jest-dom/vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import StoryCreatePage from './StoryCreatePage'
import * as storyApi from '../../api/stories'
import * as memoApi from '../../api/memos'
import { ApiError } from '../../api/http'
import type { Story } from '../../types/Story'

vi.mock('../../utils/redirect', () => ({ goToLogin: vi.fn() }))
vi.mock('../../api/stories')
vi.mock('../../api/memos')

const school: Story = {
  id: 1,
  title: '放課後の図書室',
  summary: '図書委員の二人の話',
  genres: ['学園', 'ミステリー'],
  writingDirection: 'VERTICAL',
}
const space: Story = { id: 2, title: '星の港', summary: null, genres: ['SF'], writingDirection: 'HORIZONTAL' }

function renderPage() {
  render(
    <MemoryRouter>
      <StoryCreatePage />
    </MemoryRouter>
  )
}

function storyCard(title: string) {
  return screen.getByRole('button', { name: new RegExp(`^${title}`) })
}

describe('StoryCreatePage', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({ items: [] }))))
    vi.mocked(storyApi.listStories).mockResolvedValue([school, space])
    vi.mocked(memoApi.listMemos).mockResolvedValue([])
    vi.mocked(storyApi.listDialogues).mockResolvedValue([
      { id: 5, storyId: 1, orderNo: 1, talkerName: 'ミカ', line: 'また明日' },
    ])
    vi.mocked(storyApi.suggestGenres).mockResolvedValue([])
    vi.mocked(storyApi.replaceDialogues).mockResolvedValue([])
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.resetAllMocks()
  })

  test('タイトルが空のまま保存すると、理由を出して送らない', async () => {
    renderPage()
    await userEvent.click(await screen.findByRole('button', { name: '保存' }))

    expect(screen.getByText('タイトルを入れてください')).toBeInTheDocument()
    expect(storyApi.createStory).not.toHaveBeenCalled()
  })

  test('新しく保存すると「編集中」になり、もう一度押すと作らずに置き換える', async () => {
    const created: Story = { id: 9, title: '雨の駅', summary: '', genres: [], writingDirection: 'HORIZONTAL' }
    vi.mocked(storyApi.createStory).mockResolvedValue(created)
    vi.mocked(storyApi.updateStory).mockResolvedValue(created)
    renderPage()

    await userEvent.type(await screen.findByLabelText('タイトル'), '雨の駅')
    await userEvent.click(screen.getByRole('radio', { name: '横書き' }))
    await userEvent.click(screen.getByRole('button', { name: '行を追加' }))
    await userEvent.type(screen.getByLabelText('1行目の人物名'), 'ユウ')
    await userEvent.type(screen.getByLabelText('1行目のセリフ'), '傘、ある？')
    await userEvent.click(screen.getByRole('button', { name: '行を追加' }))
    await userEvent.click(screen.getByRole('button', { name: '保存' }))

    await screen.findByText('保存しました。')
    expect(storyApi.createStory).toHaveBeenCalledWith({
      title: '雨の駅',
      summary: '',
      genres: [],
      writingDirection: 'HORIZONTAL',
    })
    // 空の行は送らない
    expect(storyApi.replaceDialogues).toHaveBeenCalledWith(9, [{ talkerName: 'ユウ', line: '傘、ある？' }])
    expect(screen.getByRole('heading', { name: '編集中：雨の駅' })).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: '保存' }))
    await waitFor(() => expect(storyApi.updateStory).toHaveBeenCalledWith(9, expect.anything()))
    expect(storyApi.createStory).toHaveBeenCalledTimes(1)
  })

  test('ジャンルを打って Enter を押さずに保存しても、そのジャンルを送る', async () => {
    vi.mocked(storyApi.createStory).mockResolvedValue({ ...space, id: 9, title: '雨の駅', genres: ['学園'] })
    renderPage()

    await userEvent.type(await screen.findByLabelText('タイトル'), '雨の駅')
    await userEvent.type(screen.getByLabelText('ジャンル'), '学園')
    await userEvent.click(screen.getByRole('button', { name: '保存' }))

    await waitFor(() => expect(storyApi.createStory).toHaveBeenCalledWith(expect.objectContaining({ genres: ['学園'] })))
  })

  test('一覧のストーリーを押すと、セリフと一緒に左へ読み込む', async () => {
    renderPage()
    await userEvent.click(await screen.findByRole('button', { name: /^放課後の図書室/ }))

    expect(await screen.findByRole('heading', { name: '編集中：放課後の図書室' })).toBeInTheDocument()
    expect(screen.getByLabelText('タイトル')).toHaveValue('放課後の図書室')
    expect(screen.getByLabelText('1行目のセリフ')).toHaveValue('また明日')
    expect(screen.getByRole('radio', { name: '縦書き' })).toBeChecked()
  })

  test('保存していない変更があると、別のストーリーを開く前に確かめる', async () => {
    renderPage()
    await userEvent.type(await screen.findByLabelText('タイトル'), '書きかけ')
    await userEvent.click(storyCard('星の港'))

    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByText('今の変更は保存されていません。保存せずに進みますか？')).toBeInTheDocument()
    expect(storyApi.listDialogues).not.toHaveBeenCalled()

    await userEvent.click(within(dialog).getByRole('button', { name: '保存せずに進む' }))
    expect(await screen.findByRole('heading', { name: '編集中：星の港' })).toBeInTheDocument()
  })

  test('ジャンルで一覧を絞り込める', async () => {
    renderPage()
    await screen.findByRole('button', { name: /^星の港/ })

    await userEvent.selectOptions(screen.getByLabelText('ジャンルで絞り込む'), 'SF')

    expect(screen.getByRole('button', { name: /^星の港/ })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^放課後の図書室/ })).not.toBeInTheDocument()
  })

  test('使われていないストーリーは、セリフも消えると確かめてから消す', async () => {
    vi.mocked(storyApi.getStoryUsage).mockResolvedValue({ mangas: [], boards: [{ id: 5, title: '港のボード' }] })
    vi.mocked(storyApi.deleteStory).mockResolvedValue()
    renderPage()

    await userEvent.click(await screen.findByRole('button', { name: 'ストーリー『星の港』のその他の操作' }))
    await userEvent.click(screen.getByRole('menuitem', { name: '削除' }))
    const dialog = await screen.findByRole('dialog')
    // 白紙ボードに並べていれば、消すと外れることも伝える（設計ルール F3）
    expect(await within(dialog).findByText('白紙ボード『港のボード』に並べています。消すと、ボードから外れます。')).toBeInTheDocument()
    expect(within(dialog).getByText('『星の港』を削除しますか？ セリフも一緒に消え、元に戻せません。')).toBeInTheDocument()

    await userEvent.click(await within(dialog).findByRole('button', { name: '削除' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(storyApi.deleteStory).toHaveBeenCalledWith(2)
    expect(screen.queryByRole('button', { name: /^星の港/ })).not.toBeInTheDocument()
  })

  test('漫画で使われているストーリーは、漫画の題を出して消させない', async () => {
    vi.mocked(storyApi.getStoryUsage).mockResolvedValue({ mangas: [{ id: 3, title: '図書室の漫画' }] })
    renderPage()

    await userEvent.click(await screen.findByRole('button', { name: 'ストーリー『放課後の図書室』のその他の操作' }))
    await userEvent.click(screen.getByRole('menuitem', { name: '削除' }))

    const dialog = await screen.findByRole('dialog', { name: 'このストーリーは消せません' })
    expect(
      within(dialog).getByText('『図書室の漫画』で使われているため、消せません。白紙ボードから外すか、先に漫画を削除してください。')
    ).toBeInTheDocument()
    expect(within(dialog).queryByRole('button', { name: '削除' })).not.toBeInTheDocument()
    expect(storyApi.deleteStory).not.toHaveBeenCalled()
  })

  test('保存に失敗したら、画面の中に知らせる', async () => {
    vi.mocked(storyApi.createStory).mockRejectedValue(new ApiError('REQUEST_FAILED', 500))
    renderPage()

    await userEvent.type(await screen.findByLabelText('タイトル'), '雨の駅')
    await userEvent.click(screen.getByRole('button', { name: '保存' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('ストーリーを保存できませんでした。')
  })

  test('ホームの「編集」から来たら（?storyId=）、そのストーリーを開いた状態にする', async () => {
    render(
      <MemoryRouter initialEntries={['/StoryCreatePage?storyId=1']}>
        <StoryCreatePage />
      </MemoryRouter>
    )

    expect(await screen.findByRole('heading', { name: '編集中：放課後の図書室' })).toBeInTheDocument()
    expect(screen.getByLabelText('1行目のセリフ')).toHaveValue('また明日')
  })

  test('「編集」から来たストーリーが無ければ、見つからないと知らせ、新しく作る形のまま', async () => {
    render(
      <MemoryRouter initialEntries={['/StoryCreatePage?storyId=99']}>
        <StoryCreatePage />
      </MemoryRouter>
    )

    expect(await screen.findByText('見つかりませんでした。消されたか、開けない物です。')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: '新しいストーリー' })).toBeInTheDocument()
  })
})
