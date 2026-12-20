import { matchesName } from './materialSearch'

describe('matchesName', () => {
  test('名前の一部で見つかる', () => {
    expect(matchesName('hero_smile.png', 'smile')).toBe(true)
    expect(matchesName('hero_smile.png', 'angry')).toBe(false)
  })

  test('大文字・小文字、全角・半角、前後の空白の違いは気にしない', () => {
    expect(matchesName('Hero.PNG', 'hero')).toBe(true)
    expect(matchesName('hero.png', 'ＨＥＲＯ')).toBe(true)
    expect(matchesName('ｶﾌｪ.png', 'カフェ')).toBe(true)
    expect(matchesName('hero.png', '  her  ')).toBe(true)
  })

  test('空の検索語は、すべてに当てはまる', () => {
    expect(matchesName('a.png', '')).toBe(true)
    expect(matchesName('a.png', '   ')).toBe(true)
  })
})
