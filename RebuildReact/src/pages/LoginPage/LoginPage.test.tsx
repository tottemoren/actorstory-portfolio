import '@testing-library/jest-dom/vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import LoginPage from './LoginPage'

function renderPage() {
  render(
    <MemoryRouter>
      <LoginPage />
    </MemoryRouter>
  )
}

async function login() {
  const user = userEvent.setup()
  await user.type(screen.getByPlaceholderText('ユーザー名'), 'ミカ')
  await user.type(screen.getByPlaceholderText('パスワード'), 'secret')
  await user.click(screen.getByRole('button', { name: 'ログイン' }))
}

function respondWith(body: object, status = 200) {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(
    new Response(JSON.stringify(body), { status })
  ))
}

describe('LoginPage', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    localStorage.clear()
  })

  test('ロゴにアプリの名前を文字で出す', () => {
    renderPage()
    expect(screen.getByRole('heading', { level: 1, name: 'ActorStory' })).toBeInTheDocument()
  })

  test('/api/auth/login でログインに成功すると、合言葉とユーザー情報を分けて保存する', async () => {
    respondWith({ id: 1, username: 'ミカ', role: 'USER', token: 'abc.def.ghi' })
    renderPage()

    await login()

    expect(vi.mocked(fetch).mock.calls[0][0]).toMatch(/\/api\/auth\/login$/)
    expect(localStorage.getItem('authToken')).toBe('abc.def.ghi')
    expect(JSON.parse(localStorage.getItem('loginUser') ?? '{}')).toEqual({ id: 1, username: 'ミカ', role: 'USER' })
  })

  test('合言葉を返さない古いバックエンドでも、ログインでき、古い合言葉は残さない', async () => {
    localStorage.setItem('authToken', 'old.token.value')
    respondWith({ id: 1, username: 'ミカ', role: 'USER' })
    renderPage()

    await login()

    expect(localStorage.getItem('authToken')).toBeNull()
    expect(JSON.parse(localStorage.getItem('loginUser') ?? '{}')).toEqual({ id: 1, username: 'ミカ', role: 'USER' })
  })

  test('合言葉の期限切れで戻ってきたときは、知らせを表示する', () => {
    sessionStorage.setItem('loginMessage', 'SESSION_EXPIRED')

    renderPage()

    expect(screen.getByRole('status')).toHaveTextContent('ログインの期限が切れました')
    sessionStorage.clear()
  })

  test('知らせが無いときは、何も表示しない', () => {
    renderPage()

    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  test('ユーザー名かパスワードが違うときは、画面の中に知らせを出し、合言葉は保存しない', async () => {
    respondWith({}, 401)
    renderPage()

    await login()

    expect(await screen.findByRole('alert')).toHaveTextContent('ユーザー名またはパスワードが違います')
    expect(localStorage.getItem('authToken')).toBeNull()
  })

  test('何度も失敗して止められたとき（429）は、待てばよいことを知らせる', async () => {
    respondWith({ status: 429, code: 'TOO_MANY_ATTEMPTS' }, 429)
    renderPage()

    await login()

    expect(await screen.findByRole('alert')).toHaveTextContent('15分ほど待ってから')
  })
})
