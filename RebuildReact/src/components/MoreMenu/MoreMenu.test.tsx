import '@testing-library/jest-dom/vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import MoreMenu from './MoreMenu'

function renderMenu(disabled = false) {
  const onDelete = vi.fn()
  render(
    <div>
      <p>外</p>
      <MoreMenu label="その他の操作" items={[{ label: '削除', danger: true, disabled, title: '理由', onSelect: onDelete }]} />
    </div>
  )
  return { onDelete }
}

describe('MoreMenu', () => {
  test('普段はメニューの中身を見せず、「…」を押すと開く', async () => {
    renderMenu()
    expect(screen.queryByRole('menuitem', { name: '削除' })).not.toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'その他の操作' }))

    expect(screen.getByRole('menuitem', { name: '削除' })).toBeInTheDocument()
  })

  test('項目を押すと、その操作を行い、メニューを閉じる', async () => {
    const { onDelete } = renderMenu()

    await userEvent.click(screen.getByRole('button', { name: 'その他の操作' }))
    await userEvent.click(screen.getByRole('menuitem', { name: '削除' }))

    expect(onDelete).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
  })

  test('外を押す・Esc で、何もせずに閉じる', async () => {
    const { onDelete } = renderMenu()

    await userEvent.click(screen.getByRole('button', { name: 'その他の操作' }))
    await userEvent.click(screen.getByText('外'))
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'その他の操作' }))
    await userEvent.keyboard('{Escape}')
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
    expect(onDelete).not.toHaveBeenCalled()
  })

  test('押せない項目は、押しても何もしない', async () => {
    const { onDelete } = renderMenu(true)

    await userEvent.click(screen.getByRole('button', { name: 'その他の操作' }))
    expect(screen.getByRole('menuitem', { name: '削除' })).toBeDisabled()
    await userEvent.click(screen.getByRole('menuitem', { name: '削除' }))

    expect(onDelete).not.toHaveBeenCalled()
  })

  test('メニューを開いている間のキー操作は、画面の近道に渡さない', async () => {
    renderMenu()
    const onWindowKey = vi.fn()
    window.addEventListener('keydown', onWindowKey)

    await userEvent.click(screen.getByRole('button', { name: 'その他の操作' }))
    await userEvent.keyboard('{Backspace}')

    expect(onWindowKey).not.toHaveBeenCalled()
    window.removeEventListener('keydown', onWindowKey)
  })
})
