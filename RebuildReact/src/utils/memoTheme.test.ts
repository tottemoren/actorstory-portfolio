import { themeName } from './memoTheme'

describe('themeName', () => {
  test('決まった7つは、辞書の名前を出す', () => {
    expect(themeName({ code: 'PLOT', name: 'plot' })).toBe('プロット')
  })

  test('自分で足したテーマは、名前をそのまま出す', () => {
    expect(themeName({ code: null, name: '没ネタ' })).toBe('没ネタ')
  })

  test('辞書に無い code は、サーバーの名前を出す', () => {
    expect(themeName({ code: 'UNKNOWN', name: '新しいテーマ' })).toBe('新しいテーマ')
  })
})
