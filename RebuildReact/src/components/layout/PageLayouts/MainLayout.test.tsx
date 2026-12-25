import '@testing-library/jest-dom/vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import MainLayout from './MainLayout'
import { RIGHT_PANEL_ID } from '../RightMenu/rightPanelConfig'
import { endGuestMode, startGuestMode } from '../../../guest/guestMode'

// 広告の枠はタイマーで画像を切り替えるので、ここでは中身の無い枠に置き換える
vi.mock('../RightMenu/Advertisement', async () => {
  const { RIGHT_PANEL_ID } = await import('../RightMenu/rightPanelConfig')
  return { default: () => <div id={RIGHT_PANEL_ID} /> }
})

function renderLayout(showAdvertisement = true) {
  localStorage.setItem('loginUser', JSON.stringify({ id: 1, username: 'あかり' }))
  return render(
    <MemoryRouter>
      <MainLayout showAdvertisement={showAdvertisement}>
        <p>本文</p>
      </MainLayout>
    </MemoryRouter>
  )
}

const menu = () => document.getElementById('left-menu')

describe('MainLayout の左のメニューの開け閉め', () => {
  afterEach(() => {
    localStorage.clear()
  })

  test('最初は開いている', () => {
    renderLayout()

    expect(menu()).not.toHaveClass('is-rail')
    expect(screen.getByRole('button', { name: 'メニューを閉じる' })).toBeInTheDocument()
  })

  test('閉じるとアイコンだけ細く残り、もう一度押すと開く', async () => {
    renderLayout()

    await userEvent.click(screen.getByRole('button', { name: 'メニューを閉じる' }))
    expect(menu()).toHaveClass('is-rail')

    await userEvent.click(screen.getByRole('button', { name: 'メニューを開く' }))
    expect(menu()).not.toHaveClass('is-rail')
  })

  test('閉じた状態をブラウザに覚え、次に開いた画面でも閉じたまま', async () => {
    const { unmount } = renderLayout()
    await userEvent.click(screen.getByRole('button', { name: 'メニューを閉じる' }))
    unmount()

    renderLayout()
    expect(screen.getByRole('button', { name: 'メニューを開く' })).toBeInTheDocument()
    expect(menu()).toHaveClass('is-rail')
  })

  test('ブラウザに覚えた物が読めないときは、開いた状態にする', () => {
    const getItem = vi.spyOn(Storage.prototype, 'getItem').mockImplementation((key) => {
      if (key === 'leftMenuOpen') throw new Error('blocked')
      return null
    })
    try {
      renderLayout()
      expect(screen.getByRole('button', { name: 'メニューを閉じる' })).toBeInTheDocument()
    } finally {
      getItem.mockRestore()
    }
  })
})

const rightPanel = () => document.getElementById(RIGHT_PANEL_ID)

describe('MainLayout の右の枠の開け閉め', () => {
  afterEach(() => {
    localStorage.clear()
  })

  test('最初は開いている', () => {
    renderLayout()

    expect(rightPanel()).toBeInTheDocument()
    const button = screen.getByRole('button', { name: '右の枠を閉じる' })
    expect(button).toHaveAttribute('aria-expanded', 'true')
    expect(button).toHaveAttribute('aria-controls', RIGHT_PANEL_ID)
  })

  test('閉じると全部隠れ、もう一度押すと開く。左のメニューには影響しない', async () => {
    renderLayout()

    await userEvent.click(screen.getByRole('button', { name: '右の枠を閉じる' }))
    expect(rightPanel()).toBeNull()
    expect(screen.getByRole('button', { name: '右の枠を開く' })).toHaveAttribute('aria-expanded', 'false')
    // 画面に無い物を指さない
    expect(screen.getByRole('button', { name: '右の枠を開く' })).not.toHaveAttribute('aria-controls')
    expect(menu()).not.toHaveClass('is-rail')

    await userEvent.click(screen.getByRole('button', { name: '右の枠を開く' }))
    expect(rightPanel()).toBeInTheDocument()
  })

  test('閉じた状態をブラウザに覚え、次に開いた画面でも閉じたまま', async () => {
    const { unmount } = renderLayout()
    await userEvent.click(screen.getByRole('button', { name: '右の枠を閉じる' }))
    unmount()

    renderLayout()
    expect(screen.getByRole('button', { name: '右の枠を開く' })).toBeInTheDocument()
    expect(rightPanel()).toBeNull()
  })

  test('左のメニューを閉じても、右の枠は開いたまま', async () => {
    renderLayout()

    await userEvent.click(screen.getByRole('button', { name: 'メニューを閉じる' }))
    expect(rightPanel()).toBeInTheDocument()
  })

  test('ブラウザに覚えた物が読めないときは、開いた状態にする', () => {
    const getItem = vi.spyOn(Storage.prototype, 'getItem').mockImplementation((key) => {
      if (key === 'rightPanelOpen') throw new Error('blocked')
      return null
    })
    try {
      renderLayout()
      expect(rightPanel()).toBeInTheDocument()
    } finally {
      getItem.mockRestore()
    }
  })

  test('右の枠の無い画面では、開け閉めのボタンを出さない', () => {
    renderLayout(false)

    expect(rightPanel()).toBeNull()
    expect(screen.queryByRole('button', { name: /右の枠を/ })).toBeNull()
  })
})

describe('MainLayout のスクロールのしかた', () => {
  afterEach(() => {
    localStorage.clear()
  })

  test('ふつうは真ん中の列の中だけで、scrollWholePage を付けた画面だけ画面全体をスクロールする', () => {
    const { container, unmount } = renderLayout()
    expect(container.querySelector('.app-wrapper')).not.toHaveClass('is-page-scroll')
    unmount()

    const page = render(
      <MemoryRouter>
        <MainLayout scrollWholePage belowContent={<p>下の場所</p>}>
          <p>本文</p>
        </MainLayout>
      </MemoryRouter>
    )
    expect(page.container.querySelector('.app-wrapper')).toHaveClass('is-page-scroll')
    // 下の場所は、左のメニュー・本文の並び（.container）の外に、横幅いっぱいで出る
    const below = screen.getByText('下の場所').closest('.page-below')
    expect(below).not.toBeNull()
    expect(below!.closest('.container')).toBeNull()
    expect(screen.getByText('本文').closest('.page-first-screen')).not.toBeNull()
  })
})

describe('MainLayout のお試しの知らせ', () => {
  afterEach(() => {
    endGuestMode()
    localStorage.clear()
  })

  test('お試し中だけ、一番上に知らせと「登録する」を出す', () => {
    const { unmount } = renderLayout()
    expect(screen.queryByRole('note')).not.toBeInTheDocument()
    unmount()

    startGuestMode()
    renderLayout()
    expect(screen.getByRole('note')).toHaveTextContent('お試し中です。閉じると消えます。登録すると保存できます。')
    expect(screen.getByRole('button', { name: '登録する' })).toBeInTheDocument()
  })
})
