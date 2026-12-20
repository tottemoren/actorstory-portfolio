import { act, fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'

import GenreInput from './GenreInput'

const suggestGenres = vi.fn()
vi.mock('../../api/stories', () => ({ suggestGenres: (q: string) => suggestGenres(q) }))

function Harness({ initial = [] as string[] }) {
  const [genres, setGenres] = useState(initial)
  return (
    <>
      <GenreInput value={genres} onChange={setGenres} />
      <output data-testid="value">{genres.join('|')}</output>
    </>
  )
}

describe('GenreInput', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    suggestGenres.mockResolvedValue([])
  })
  afterEach(() => {
    vi.useRealTimers()
    suggestGenres.mockReset()
  })

  test('Enter で札になり、× で外せる', () => {
    render(<Harness />)
    const input = screen.getByRole('textbox', { name: 'ジャンル' })
    fireEvent.change(input, { target: { value: ' ＳＦ ' } })
    fireEvent.keyDown(input, { key: 'Enter' })

    expect(screen.getByTestId('value')).toHaveTextContent('SF')
    fireEvent.click(screen.getByRole('button', { name: 'ジャンル『SF』を外す' }))
    expect(screen.getByTestId('value')).toHaveTextContent('')
  })

  test('表記ゆれが同じジャンルは2つ入れない', () => {
    render(<Harness initial={['ほのぼの']} />)
    const input = screen.getByRole('textbox', { name: 'ジャンル' })
    fireEvent.change(input, { target: { value: 'ホノボノ' } })
    fireEvent.keyDown(input, { key: 'Enter' })

    expect(screen.getByTestId('value')).toHaveTextContent(/^ほのぼの$/)
  })

  test('3つ入れると、それ以上は入力欄が出ない', () => {
    render(<Harness initial={['a', 'b', 'c']} />)
    expect(screen.queryByRole('textbox', { name: 'ジャンル' })).not.toBeInTheDocument()
    expect(screen.getByText('ジャンルは3つまでです')).toBeInTheDocument()
  })

  test('入力が止まると候補を出し、選ぶと札になる', async () => {
    suggestGenres.mockResolvedValue(['冒険', 'ほのぼの'])
    render(<Harness initial={['ホノボノ']} />)
    fireEvent.change(screen.getByRole('textbox', { name: 'ジャンル' }), { target: { value: 'ぼ' } })
    await act(async () => {
      await vi.advanceTimersByTimeAsync(300)
    })

    expect(suggestGenres).toHaveBeenCalledWith('ぼ')
    // すでに入っているもの（表記ゆれも含めて）は候補に出さない
    expect(screen.queryByRole('button', { name: 'ほのぼの' })).not.toBeInTheDocument()
    fireEvent.mouseDown(screen.getByRole('button', { name: '冒険' }))
    expect(screen.getByTestId('value')).toHaveTextContent('ホノボノ|冒険')
  })
})
