import '@testing-library/jest-dom/vitest'
import { render, screen } from '@testing-library/react'
import App from './App'

describe('App のルート', () => {
  beforeEach(() => {
    localStorage.setItem('loginUser', JSON.stringify({ id: 1, username: 'mika' }))
    // 画面が呼ぶ API（フォルダの一覧など）は、空の一覧を返す
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({ items: [] }))))
  })

  afterEach(() => {
    localStorage.clear()
    vi.unstubAllGlobals()
  })

  test('/BlankBoardPage は準備中の画面を広告なしで表示する', () => {
    window.history.pushState({}, '', '/BlankBoardPage')

    const { container } = render(<App />)

    expect(screen.getByRole('heading', { name: '白紙ボード' })).toBeInTheDocument()
    expect(screen.getByText('この画面は準備中です。')).toBeInTheDocument()
    expect(container.querySelector('.coming-soon-page')).not.toBeNull()
    expect(container.querySelector('.right-menu')).toBeNull()
  })

  test('/IllustrationPage（左のメニューの「イラスト」）は素材画面を表示する', async () => {
    window.history.pushState({}, '', '/IllustrationPage')

    render(<App />)

    expect(screen.getByRole('heading', { level: 1, name: 'イラスト素材' })).toBeInTheDocument()
    expect(await screen.findByText('フォルダがありません。「新しいフォルダを作る」から作りましょう。')).toBeInTheDocument()
  })
})
