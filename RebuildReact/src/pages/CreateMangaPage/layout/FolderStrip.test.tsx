import '@testing-library/jest-dom/vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import FolderStrip from './FolderStrip'
import type { Folder } from '../../../types/Folder'

const folders: Folder[] = [
  { id: 1, name: '人物' },
  { id: 2, name: '背景' },
]

function renderStrip(props: Partial<React.ComponentProps<typeof FolderStrip>> = {}) {
  const defaults = {
    folders,
    coverUrls: {},
    selectedFolderId: null,
    onSelect: vi.fn(),
  }
  const merged = { ...defaults, ...props }
  render(<FolderStrip {...merged} />)
  return merged
}

describe('FolderStrip', () => {
  test('フォルダ名が、各フォルダのボタンの中に表示される', () => {
    renderStrip()

    expect(screen.getByRole('button', { name: '人物' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '背景' })).toBeInTheDocument()
  })

  test('選択中のフォルダだけが押された状態になる', () => {
    renderStrip({ selectedFolderId: 2 })

    expect(screen.getByRole('button', { name: '背景' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: '人物' })).toHaveAttribute('aria-pressed', 'false')
  })

  test('素材があるフォルダは1枚目を表紙にし、無いフォルダはアイコンを出す', () => {
    renderStrip({ coverUrls: { 1: '/uploads/materials/1/cover.png' } })

    const covers = document.querySelectorAll('.FolderStrip-cover img')
    expect(covers).toHaveLength(1)
    expect(covers[0].getAttribute('src')).toContain('/uploads/materials/1/cover.png')
    expect(screen.getAllByTestId('folder-cover-icon')).toHaveLength(1)
  })

  test('フォルダを押すと、そのフォルダのIDが渡される', async () => {
    const { onSelect } = renderStrip({ selectedFolderId: 1 })

    await userEvent.click(screen.getByRole('button', { name: '背景' }))

    expect(onSelect).toHaveBeenCalledWith(2)
  })

  test('フォルダが1つも無いときは、素材画面（イラスト）で作る案内を出す', () => {
    renderStrip({ folders: [] })

    expect(screen.getByText(/「イラスト」で作りましょう/)).toBeInTheDocument()
  })

  test('フォルダを作るボタンは置かない（作るのは素材画面で行う）', () => {
    renderStrip()

    expect(screen.queryByRole('button', { name: '素材フォルダを作る' })).not.toBeInTheDocument()
  })
})
