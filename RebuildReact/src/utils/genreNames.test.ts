import { describe, expect, test } from 'vitest'
import { displayGenre, normalizeGenre } from './genreNames'

describe('genreNames', () => {
  test('全角・半角、ひらがな・カタカナ、大文字・小文字、空白の違いをまとめる', () => {
    expect(normalizeGenre(' ほのぼの ')).toBe(normalizeGenre('ホノボノ'))
    expect(normalizeGenre('ﾐｽﾃﾘｰ')).toBe(normalizeGenre('ミステリー'))
    expect(normalizeGenre('ＳＦ')).toBe(normalizeGenre('sf'))
  })

  test('違う言葉はまとめない', () => {
    expect(normalizeGenre('ハハ')).not.toBe(normalizeGenre('パパ'))
  })

  test('画面に出す名前は、全角の英数字と空白だけを整える', () => {
    expect(displayGenre(' ＳＦ　ほのぼの ')).toBe('SF ほのぼの')
  })
})
