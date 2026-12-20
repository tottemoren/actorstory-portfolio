import { isComposing } from './isComposing'

describe('isComposing', () => {
  test('変換の途中（isComposing が true）なら true', () => {
    expect(isComposing(new KeyboardEvent('keydown', { key: 'Enter', isComposing: true }))).toBe(true)
  })

  test('Safari の確定の Enter（isComposing は false で keyCode が 229）も true', () => {
    expect(isComposing(new KeyboardEvent('keydown', { key: 'Enter', keyCode: 229 }))).toBe(true)
  })

  test('変換していない Enter なら false', () => {
    expect(isComposing(new KeyboardEvent('keydown', { key: 'Enter', keyCode: 13 }))).toBe(false)
  })
})
