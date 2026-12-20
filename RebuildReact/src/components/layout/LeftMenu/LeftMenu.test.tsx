import '@testing-library/jest-dom/vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import LeftMenu from './LeftMenu'

function CurrentPath() {
  return <p data-testid="current-path">{useLocation().pathname}</p>
}

function renderAt(path: string, variant?: 'full' | 'rail') {
  render(
    <MemoryRouter initialEntries={[path]}>
      <LeftMenu variant={variant} />
      <Routes>
        <Route path="*" element={<CurrentPath />} />
      </Routes>
    </MemoryRouter>
  )
}

describe('LeftMenu', () => {
  test('6つのメニューが決めた順番で表示される', () => {
    renderAt('/home')

    expect(screen.getAllByRole('button').map((button) => button.textContent)).toEqual([
      'ホーム',
      '漫画創作',
      'イラスト',
      '白紙ボード',
      'ストーリー創作',
      'アイデア帳',
    ])
  })

  test('作るものの種類ごとに、種類の色のクラスが付く（ホームには付けない）', () => {
    renderAt('/home')

    expect(screen.getByRole('button', { name: '漫画創作' })).toHaveClass('kind-manga')
    expect(screen.getByRole('button', { name: 'イラスト' })).toHaveClass('kind-illustration')
    expect(screen.getByRole('button', { name: '白紙ボード' })).toHaveClass('kind-board')
    expect(screen.getByRole('button', { name: 'ストーリー創作' })).toHaveClass('kind-story')
    expect(screen.getByRole('button', { name: 'アイデア帳' })).toHaveClass('kind-memo')
    expect(screen.getByRole('button', { name: 'ホーム' }).className).not.toContain('kind-')
  })

  test('準備中の画面へも移動できる', async () => {
    renderAt('/home')

    await userEvent.click(screen.getByRole('button', { name: '白紙ボード' }))
    expect(screen.getByTestId('current-path')).toHaveTextContent('/BlankBoardPage')

    await userEvent.click(screen.getByRole('button', { name: 'イラスト' }))
    expect(screen.getByTestId('current-path')).toHaveTextContent('/IllustrationPage')
  })

  test('今いる画面のメニューだけが現在地になる', () => {
    renderAt('/MemoPage')

    expect(screen.getByRole('button', { name: 'アイデア帳' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('button', { name: 'ホーム' })).not.toHaveAttribute('aria-current')
  })

  test('漫画作成の編集画面では「漫画創作」が現在地になる', () => {
    renderAt('/CreateMangaPage')

    expect(screen.getByRole('button', { name: '漫画創作' })).toHaveAttribute('aria-current', 'page')
  })

  test('「漫画創作」を押すと漫画一覧へ移動し、そこでも現在地になる', async () => {
    renderAt('/home')

    await userEvent.click(screen.getByRole('button', { name: '漫画創作' }))

    expect(screen.getByTestId('current-path')).toHaveTextContent('/MangaListPage')
    expect(screen.getByRole('button', { name: '漫画創作' })).toHaveAttribute('aria-current', 'page')
  })

  test('メニューを押すとその画面へ移動する', async () => {
    renderAt('/home')

    await userEvent.click(screen.getByRole('button', { name: 'ストーリー創作' }))

    expect(screen.getByTestId('current-path')).toHaveTextContent('/StoryCreatePage')
  })

  test('細い形でも、6つのメニューの名前が読み上げられ、押すと移動できる', async () => {
    renderAt('/home', 'rail')

    expect(document.getElementById('left-menu')).toHaveClass('is-rail')
    const story = screen.getByRole('button', { name: 'ストーリー創作' })
    expect(story).toHaveAttribute('title', 'ストーリー創作')
    expect(screen.getAllByRole('button')).toHaveLength(6)

    await userEvent.click(story)
    expect(screen.getByTestId('current-path')).toHaveTextContent('/StoryCreatePage')
  })
})
