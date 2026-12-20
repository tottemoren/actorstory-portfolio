import { fireEvent, render, screen } from '@testing-library/react'

import EditorHeader from './EditorHeader'

function renderHeader(onRename = vi.fn()) {
  render(
    <EditorHeader
      title="はじまりの話"
      stories={[]}
      hasUnsaved={false}
      isSaving={false}
      onRename={onRename}
      onOpenStory={vi.fn()}
      onSave={vi.fn()}
      isExporting={false}
    />
  )
  const input = screen.getByRole('textbox', { name: /タイトル/ })
  input.focus()
  fireEvent.change(input, { target: { value: '新しい題名' } })
  return { input, onRename }
}

describe('EditorHeader のタイトル', () => {
  test('日本語の変換を確定する Enter では、タイトルを確定しない', () => {
    const { input, onRename } = renderHeader()
    fireEvent.keyDown(input, { key: 'Enter', isComposing: true })
    fireEvent.keyDown(input, { key: 'Enter', keyCode: 229 })
    expect(input).toHaveFocus()
    expect(onRename).not.toHaveBeenCalled()
  })

  test('変換していない Enter では、今までどおりタイトルを確定する', () => {
    const { input, onRename } = renderHeader()
    fireEvent.keyDown(input, { key: 'Enter', keyCode: 13 })
    expect(input).not.toHaveFocus()
    expect(onRename).toHaveBeenCalledWith('新しい題名')
  })
})
