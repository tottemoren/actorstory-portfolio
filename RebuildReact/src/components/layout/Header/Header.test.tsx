import '@testing-library/jest-dom/vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import Header from './Header'
import { endGuestMode, isGuestMode, startGuestMode } from '../../../guest/guestMode'

function renderWithUser(user: object, isMenuOpen = true, onToggleMenu = () => {}) {
  localStorage.setItem('loginUser', JSON.stringify(user))
  render(
    <MemoryRouter>
      <Header isMenuOpen={isMenuOpen} onToggleMenu={onToggleMenu} />
    </MemoryRouter>
  )
}

describe('Header', () => {
  afterEach(() => {
    localStorage.clear()
  })

  test('プロフィール画像がないときは、ユーザー名の1文字目を表示する', () => {
    renderWithUser({ id: 1, username: 'あかり' })

    const profileButton = screen.getByTitle('プロフィール画像を変更')
    expect(profileButton).toHaveTextContent('あ')
    expect(screen.queryByAltText('プロフィール画像')).not.toBeInTheDocument()
  })

  test('プロフィール画像があるときは、画像を表示する', () => {
    renderWithUser({ id: 1, username: 'あかり', profileImageUrl: '/uploads/profile.png' })

    expect(screen.getByAltText('プロフィール画像')).toBeInTheDocument()
  })

  test('ロゴと検索ボタンに、読み上げ用の名前が付いている', () => {
    renderWithUser({ id: 1, username: 'あかり' })

    expect(screen.getByRole('button', { name: 'ActorStory（再読み込み）' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '検索' })).toBeInTheDocument()
  })

  test('メニューが開いているときは、ロゴの左に「メニューを閉じる」ボタンがある', async () => {
    const onToggleMenu = vi.fn()
    renderWithUser({ id: 1, username: 'あかり' }, true, onToggleMenu)

    const button = screen.getByRole('button', { name: 'メニューを閉じる' })
    expect(button).toHaveAttribute('aria-expanded', 'true')
    expect(button).toHaveAttribute('aria-controls', 'left-menu')

    await userEvent.click(button)
    expect(onToggleMenu).toHaveBeenCalledTimes(1)
  })

  test('メニューが閉じているときは、「メニューを開く」ボタンになる', () => {
    renderWithUser({ id: 1, username: 'あかり' }, false)

    expect(screen.getByRole('button', { name: 'メニューを開く' })).toHaveAttribute('aria-expanded', 'false')
  })

  test('検索欄で日本語の変換を確定する Enter では検索せず、変換していない Enter で検索する', () => {
    const alert = vi.spyOn(window, 'alert').mockImplementation(() => {})
    renderWithUser({ id: 1, username: 'あかり' })
    const input = screen.getByPlaceholderText('アイデア帳・ストーリーを検索')
    fireEvent.change(input, { target: { value: 'さがす' } })

    fireEvent.keyDown(input, { key: 'Enter', isComposing: true })
    fireEvent.keyDown(input, { key: 'Enter', keyCode: 229 })
    expect(alert).not.toHaveBeenCalled()

    fireEvent.keyDown(input, { key: 'Enter', keyCode: 13 })
    expect(alert).toHaveBeenCalledTimes(1)
    alert.mockRestore()
  })

  test('お試し中は、プロフィール画像を変えられず、ログアウトの代わりに「お試しを終える」を出す', async () => {
    startGuestMode()
    render(
      <MemoryRouter>
        <Header isMenuOpen onToggleMenu={() => {}} />
      </MemoryRouter>
    )

    expect(screen.getByTitle('お試し中は使えません。登録すると使えます。')).toBeDisabled()
    await userEvent.setup().click(screen.getByRole('button', { name: 'お試しを終える' }))
    expect(isGuestMode()).toBe(false)
    endGuestMode()
  })
})
