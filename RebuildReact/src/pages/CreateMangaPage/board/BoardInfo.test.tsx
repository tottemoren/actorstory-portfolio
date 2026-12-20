import { fireEvent, render, screen } from '@testing-library/react'

import BoardInfo from './BoardInfo'

function renderInfo() {
  const onSave = vi.fn()
  render(<BoardInfo title="ボード" concept={null} onSave={onSave} />)
  const input = screen.getByRole('textbox', { name: /ボードの名前/ })
  input.focus()
  fireEvent.change(input, { target: { value: '新しいボード' } })
  return { input, onSave }
}

describe('BoardInfo の名前', () => {
  test('日本語の変換を確定する Enter では、名前を確定しない', () => {
    const { input, onSave } = renderInfo()
    fireEvent.keyDown(input, { key: 'Enter', isComposing: true })
    fireEvent.keyDown(input, { key: 'Enter', keyCode: 229 })
    expect(input).toHaveFocus()
    expect(onSave).not.toHaveBeenCalled()
  })

  test('変換していない Enter では、今までどおり名前を確定する', () => {
    const { input, onSave } = renderInfo()
    fireEvent.keyDown(input, { key: 'Enter', keyCode: 13 })
    expect(onSave).toHaveBeenCalledWith('新しいボード', null)
  })
})
