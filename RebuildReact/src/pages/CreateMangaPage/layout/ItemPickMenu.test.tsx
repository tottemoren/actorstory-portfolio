import '@testing-library/jest-dom/vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { EditorItem } from '../editor/canvasConvert'
import ItemPickMenu from './ItemPickMenu'

const base = { x: 0, y: 0, width: 10, height: 10, zIndex: 1 }
const items: EditorItem[] = [
  { ...base, key: 'b', type: 'BALLOON', text: 'もう行くの？\nまってよ、ねえ' },
  { ...base, key: 'e', type: 'BALLOON', text: '' },
  { ...base, key: 'img', type: 'IMAGE', materialId: 10 },
  { ...base, key: 'f', type: 'FRAME' },
]

function renderMenu() {
  const onPick = vi.fn()
  const onClose = vi.fn()
  render(
    <div>
      <p>外</p>
      <ItemPickMenu
        items={items}
        materialUrls={{ 10: '/uploads/materials/1/a.png' }}
        left={10}
        top={20}
        openUp={false}
        onPick={onPick}
        onClose={onClose}
      />
    </div>
  )
  return { onPick, onClose }
}

describe('ItemPickMenu', () => {
  test('手前から順に、種類と吹き出しの文字の始めを並べ、最初の項目に合わせる', () => {
    renderMenu()

    const names = screen.getAllByRole('menuitem').map((item) => item.textContent)
    expect(names).toEqual(['吹き出し「もう行くの？ まって…」', '吹き出し（文字なし）', '画像', 'コマ枠'])
    expect(screen.getAllByRole('menuitem')[0]).toHaveFocus()
  })

  test('押した物を選ぶ。外を押すか Esc で閉じる', async () => {
    const { onPick, onClose } = renderMenu()

    await userEvent.click(screen.getByRole('menuitem', { name: 'コマ枠' }))
    expect(onPick).toHaveBeenCalledWith('f')

    await userEvent.keyboard('{Escape}')
    await userEvent.click(screen.getByText('外'))
    expect(onClose).toHaveBeenCalledTimes(2)
  })
})
