import { balloonTextBox, layoutVertical } from './balloonText'

// 文字を置く四角：幅 100（文字の大きさ 20 なら、列は 1.4 倍の 28 ずつ）、高さ 60（1列に3文字）
const box = { x: 0, y: 0, width: 100, height: 60 }

describe('balloonText', () => {
  test('縦書きは、上から下へ並べ、列は右から左へ進む。かたまりは四角の真ん中に置く', () => {
    const placed = layoutVertical('あいうえ', box, 20)

    // 2列（3文字＋1文字）。かたまりの幅は 28 + 20 = 48 なので、右の列の左端は (100 + 48) / 2 - 20 = 54
    expect(placed.map((p) => [p.char, p.x, p.y])).toEqual([
      ['あ', 54, 0],
      ['い', 54, 20],
      ['う', 54, 40],
      ['え', 26, 0],
    ])
  })

  test('改行で次の列へ移る。短い文は、上下も真ん中に置く', () => {
    const placed = layoutVertical('あ\nい', box, 20)

    expect(placed).toEqual([
      { char: 'あ', x: 54, y: 20, rotate: false },
      { char: 'い', x: 26, y: 20, rotate: false },
    ])
  })

  test('かっこは縦向きの字にし、伸ばす記号は回し、句読点は右上に寄せる', () => {
    const [open, long, comma, close] = layoutVertical('「ー、」', { x: 0, y: 0, width: 100, height: 200 }, 20)

    expect(open).toMatchObject({ char: '﹁', rotate: false })
    expect(long).toMatchObject({ char: 'ー', rotate: true })
    expect(comma).toMatchObject({ char: '、', x: open.x + 12, y: open.y + 40 - 12 })
    expect(close.char).toBe('﹂')
  })

  test('文字が無ければ、何も置かない', () => {
    expect(layoutVertical('', box, 20)).toEqual([])
  })

  test('文字を置く四角は、楕円の内側に収まる大きさで、真ん中にある', () => {
    const textBox = balloonTextBox(200, 100)
    expect(textBox.x).toBeCloseTo(28)
    expect(textBox.y).toBeCloseTo(14)
    expect(textBox.width).toBeCloseTo(144)
    expect(textBox.height).toBeCloseTo(72)
  })
})
