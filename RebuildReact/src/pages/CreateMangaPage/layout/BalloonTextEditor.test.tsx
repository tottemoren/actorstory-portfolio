import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import BalloonTextEditor from './BalloonTextEditor'

function renderEditor(onDone = vi.fn(), vertical = true) {
  render(
    <>
      <BalloonTextEditor
        text="行こう"
        vertical={vertical}
        left={10}
        top={20}
        width={100}
        height={150}
        fontSize={13}
        fontFamily="sans-serif"
        onDone={onDone}
      />
      <button type="button">ほかの所</button>
    </>
  )
  return onDone
}

describe('BalloonTextEditor', () => {
  test('開くと入力欄に今の文字が入り、続きから打てる。縦書きなら縦の見た目にする', async () => {
    renderEditor()
    const area = screen.getByRole('textbox', { name: /吹き出しの文字/ })

    expect(area).toHaveFocus()
    expect(area).toHaveValue('行こう')
    expect(area).toHaveClass('is-vertical')
    await userEvent.type(area, '！')
    expect(area).toHaveValue('行こう！')
  })

  test('Esc で入力を終え、文字を1回だけ伝える', async () => {
    const onDone = renderEditor()

    await userEvent.type(screen.getByRole('textbox'), 'よ{Escape}')
    await userEvent.click(screen.getByRole('button', { name: 'ほかの所' }))

    expect(onDone).toHaveBeenCalledTimes(1)
    expect(onDone).toHaveBeenCalledWith('行こうよ')
  })

  test('ほかの所を押しても入力を終える。Enter だけなら改行になる', async () => {
    const onDone = renderEditor(vi.fn(), false)

    await userEvent.type(screen.getByRole('textbox'), '{Enter}今')
    expect(onDone).not.toHaveBeenCalled()
    await userEvent.click(screen.getByRole('button', { name: 'ほかの所' }))

    expect(onDone).toHaveBeenCalledWith('行こう\n今')
  })

  test('日本語の変換をやめる Esc では、入力を終えない', () => {
    const onDone = renderEditor()
    const area = screen.getByRole('textbox')

    fireEvent.keyDown(area, { key: 'Escape', isComposing: true })
    fireEvent.keyDown(area, { key: 'Escape', keyCode: 229 })
    expect(onDone).not.toHaveBeenCalled()
    expect(area).toHaveFocus()
  })
})
