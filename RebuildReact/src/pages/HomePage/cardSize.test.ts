import { describe, expect, test } from 'vitest'
import { cardSize } from './cardSize'

describe('cardSize', () => {
  test('空・短い文は小', () => {
    expect(cardSize('')).toBe('small')
    expect(cardSize(null)).toBe('small')
    expect(cardSize('あ'.repeat(59))).toBe('small')
  })

  test('60文字から中、200文字から大', () => {
    expect(cardSize('あ'.repeat(60))).toBe('medium')
    expect(cardSize('あ'.repeat(199))).toBe('medium')
    expect(cardSize('あ'.repeat(200))).toBe('large')
  })

  test('前後の空白は数えない', () => {
    expect(cardSize(`  ${'あ'.repeat(59)}  \n`)).toBe('small')
  })

  test('改行は1つで20文字ぶんに数える', () => {
    expect(cardSize(['あ', 'い', 'う', 'え'].join('\n'))).toBe('medium')
  })
})
