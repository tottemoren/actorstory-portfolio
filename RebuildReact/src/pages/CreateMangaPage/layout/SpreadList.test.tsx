import '@testing-library/jest-dom/vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { EditorSpread } from '../editor/canvasConvert'
import SpreadList from './SpreadList'

const spreads: EditorSpread[] = [1, 2, 3].map((id) => ({ id, pages: [{ id: id * 10, items: [] }, { id: id * 10 + 1, items: [] }] }))

function renderList(overrides: Partial<React.ComponentProps<typeof SpreadList>> = {}) {
  const props = {
    spreads,
    materialUrls: {},
    currentSpreadId: 2,
    unsavedSpreadIds: [3],
    onShow: vi.fn(),
    onAdd: vi.fn(),
    onDelete: vi.fn(),
    onReorder: vi.fn(),
    ...overrides,
  }
  const { container } = render(<SpreadList {...props} />)
  return { props, container }
}

describe('SpreadList', () => {
  test('見開きごとにサムネイルと名前を並べ、表示中の見開きと、保存していない見開きを示す', () => {
    const { container } = renderList()

    expect(container.querySelectorAll('svg.SpreadThumbnail')).toHaveLength(3)
    expect(screen.getByRole('button', { name: '3–4 ページ' })).toHaveAttribute('aria-current', 'true')
    expect(screen.getByRole('button', { name: /^5–6 ページ●?$/ })).toHaveTextContent('●')
  })

  test('押すと、その見開きを表示する', async () => {
    const { props } = renderList()

    await userEvent.click(screen.getByRole('button', { name: '1–2 ページ' }))

    expect(props.onShow).toHaveBeenCalledWith(1)
  })

  test('ドラッグして別の見開きの上で離すと、その前に並べ替える', () => {
    const { props } = renderList()
    const items = screen.getAllByRole('listitem')

    fireEvent.dragStart(items[2])
    fireEvent.drop(items[0])

    expect(props.onReorder).toHaveBeenCalledWith([3, 1, 2])
  })

  test('削除は「…」のメニューの中にあり、選ぶと知らせる', async () => {
    const { props } = renderList()
    expect(screen.queryByRole('menuitem', { name: 'この見開きを削除' })).not.toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: '1–2 ページのその他の操作' }))
    await userEvent.click(screen.getByRole('menuitem', { name: 'この見開きを削除' }))

    expect(props.onDelete).toHaveBeenCalledWith(1)
  })

  test('見開きが1つしか無いときは、削除できない', async () => {
    renderList({ spreads: [spreads[0]], currentSpreadId: 1, unsavedSpreadIds: [] })

    await userEvent.click(screen.getByRole('button', { name: '1–2 ページのその他の操作' }))

    expect(screen.getByRole('menuitem', { name: 'この見開きを削除' })).toBeDisabled()
  })
})
