import { apiFetch, clearAuthToken, getAuthToken, itemsOf, onUnauthorized, setAuthToken, takeLoginMessage } from './api'
import { goToLogin } from './redirect'

vi.mock('./redirect', () => ({ goToLogin: vi.fn() }))

function lastRequest(fetchMock: ReturnType<typeof vi.fn>) {
  const [url, init] = fetchMock.mock.calls[0]
  return { url: url as string, headers: new Headers((init as RequestInit).headers) }
}

describe('apiFetch', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('ok')))
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    localStorage.clear()
  })

  test('合言葉があれば、Authorization ヘッダーに付けて送る', async () => {
    setAuthToken('abc.def.ghi')

    await apiFetch('/api/memos')

    const { url, headers } = lastRequest(fetch as ReturnType<typeof vi.fn>)
    expect(url).toBe(`${import.meta.env.VITE_API_BASE_URL}/api/memos`)
    expect(headers.get('Authorization')).toBe('Bearer abc.def.ghi')
  })

  test('合言葉がなければ、Authorization ヘッダーは付けない', async () => {
    await apiFetch('/api/memos')

    const { headers } = lastRequest(fetch as ReturnType<typeof vi.fn>)
    expect(headers.has('Authorization')).toBe(false)
  })

  test('呼び出し側が指定したヘッダーと送信内容は、そのまま送る', async () => {
    setAuthToken('abc.def.ghi')

    await apiFetch('/api/memos', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{"title":"x"}',
    })

    const [, init] = (fetch as ReturnType<typeof vi.fn>).mock.calls[0]
    const headers = new Headers((init as RequestInit).headers)
    expect((init as RequestInit).method).toBe('POST')
    expect((init as RequestInit).body).toBe('{"title":"x"}')
    expect(headers.get('Content-Type')).toBe('application/json')
    expect(headers.get('Authorization')).toBe('Bearer abc.def.ghi')
  })

  test('合言葉を消すと、以後は付けない', async () => {
    setAuthToken('abc.def.ghi')
    clearAuthToken()

    await apiFetch('/api/memos')

    expect(getAuthToken()).toBeNull()
    const { headers } = lastRequest(fetch as ReturnType<typeof vi.fn>)
    expect(headers.has('Authorization')).toBe(false)
  })
})

describe('apiFetch の 401 の扱い（設計ルール A3）', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.mocked(goToLogin).mockClear()
    localStorage.clear()
    sessionStorage.clear()
  })

  test('401 が返ると、合言葉と利用者の情報を消し、知らせを残してログイン画面に戻す', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('', { status: 401 })))
    setAuthToken('expired.token.value')
    localStorage.setItem('loginUser', '{"id":1}')

    const response = await apiFetch('/api/memos')

    expect(response.status).toBe(401)
    expect(getAuthToken()).toBeNull()
    expect(localStorage.getItem('loginUser')).toBeNull()
    expect(takeLoginMessage()).toBe('SESSION_EXPIRED')
    expect(goToLogin).toHaveBeenCalledTimes(1)
  })

  test('ログイン（/api/auth/login）の 401 では、ログイン画面に戻さない（画面が自分で扱う）', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('', { status: 401 })))

    await apiFetch('/api/auth/login', { method: 'POST' })

    expect(goToLogin).not.toHaveBeenCalled()
    expect(takeLoginMessage()).toBeNull()
  })

  test('書きかけを退避した画面があれば、知らせを「続きから戻せる」にする（設計ルール A1）', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('', { status: 401 })))
    const nothingKept = vi.fn(() => false)
    const draftKept = vi.fn(() => true)
    const stopNothing = onUnauthorized(nothingKept)
    const stopDraft = onUnauthorized(draftKept)

    await apiFetch('/api/mangas/1')

    expect(nothingKept).toHaveBeenCalledTimes(1)
    expect(draftKept).toHaveBeenCalledTimes(1)
    expect(takeLoginMessage()).toBe('SESSION_EXPIRED_DRAFT_KEPT')
    stopNothing()
    stopDraft()
  })

  test('登録をやめた画面は、401 のときに呼ばれない', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('', { status: 401 })))
    const listener = vi.fn(() => true)
    onUnauthorized(listener)()

    await apiFetch('/api/memos')

    expect(listener).not.toHaveBeenCalled()
    expect(takeLoginMessage()).toBe('SESSION_EXPIRED')
  })

  test('知らせは1回読むと消える', () => {
    sessionStorage.setItem('loginMessage', 'SESSION_EXPIRED')

    expect(takeLoginMessage()).toBe('SESSION_EXPIRED')
    expect(takeLoginMessage()).toBeNull()
  })
})

describe('ログイン・登録には合言葉を付けない', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('ok')))
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    localStorage.clear()
  })

  test.each(['/api/auth/login', '/api/auth/register'])('%s には、期限切れの合言葉が残っていても付けない', async (path) => {
    setAuthToken('expired.token.value')

    await apiFetch(path, { method: 'POST' })

    const { headers } = lastRequest(fetch as ReturnType<typeof vi.fn>)
    expect(headers.has('Authorization')).toBe(false)
  })
})

describe('itemsOf', () => {
  test('{ items: [...] } の形から一覧を取り出す', () => {
    expect(itemsOf<number>({ items: [1, 2] })).toEqual([1, 2])
  })

  test('前の形（配列そのもの）も受け付ける', () => {
    expect(itemsOf<number>([3, 4])).toEqual([3, 4])
  })

  test('どちらでもないときは空にする', () => {
    expect(itemsOf<number>({ message: 'error' })).toEqual([])
    expect(itemsOf<number>(null)).toEqual([])
  })
})

