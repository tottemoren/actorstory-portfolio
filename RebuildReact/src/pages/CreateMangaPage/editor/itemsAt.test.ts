import type { EditorItem, EditorSpread } from './canvasConvert'
import { balloonAt, itemsAt } from './itemsAt'

function item(key: string, type: EditorItem['type'], x: number, y: number, size: number, zIndex: number, children?: EditorItem[]): EditorItem {
  return { key, type, materialId: type === 'IMAGE' ? 1 : undefined, x, y, width: size, height: size, zIndex, children }
}

// 右のページ（pages[0]。見開きの x 1000〜2000）に、枠（見開きの x 1100〜1600）。枠の中に、枠いっぱいの画像 big と、小さい画像 small。
// 紙の上には、枠の線をまたぐ吹き出し b。左のページ（x 0〜1000）に画像 left
function spread(): EditorSpread {
  return {
    id: 1,
    pages: [
      {
        id: 11,
        items: [
          item('frame', 'FRAME', 100, 100, 500, 1, [item('big', 'IMAGE', 0, 0, 500, 1), item('small', 'IMAGE', 50, 50, 100, 2)]),
          item('b', 'BALLOON', 500, 500, 200, 2),
        ],
      },
      { id: 12, items: [item('left', 'IMAGE', 0, 0, 300, 1)] },
    ],
  }
}

const keys = (s: EditorSpread, x: number, y: number) => itemsAt(s, { x, y }).map((found) => found.key)

describe('itemsAt', () => {
  test('手前から順に並べる。枠の中の物は、枠そのものより手前に並べる', () => {
    expect(keys(spread(), 1180, 180)).toEqual(['small', 'big', 'frame'])
    expect(keys(spread(), 1550, 550)).toEqual(['b', 'big', 'frame'])
    expect(keys(spread(), 1300, 300)).toEqual(['big', 'frame'])
  })

  test('左のページの物は、見開きの左上からの位置で探す。何も無い所では空', () => {
    expect(keys(spread(), 100, 100)).toEqual(['left'])
    expect(keys(spread(), 1050, 50)).toEqual([])
  })

  test('枠からはみ出した部分（見えない部分）は数えない', () => {
    const overflowing = spread()
    overflowing.pages[0].items[0].children = [item('wide', 'IMAGE', 400, 0, 300, 1)]

    expect(keys(overflowing, 1650, 150)).toEqual([])
    expect(keys(overflowing, 1550, 150)).toEqual(['wide', 'frame'])
  })
})

describe('balloonAt（白紙ボードの文を貼る先）', () => {
  test('押した所の一番手前の吹き出しを返す。画像の上でも、吹き出しが下にあれば吹き出し', () => {
    expect(balloonAt(spread(), { x: 1550, y: 550 })?.key).toBe('b')
  })

  test('吹き出しが無い所では null（新しい吹き出しを作る）', () => {
    expect(balloonAt(spread(), { x: 1300, y: 300 })).toBeNull()
    expect(balloonAt(spread(), { x: 1050, y: 50 })).toBeNull()
  })
})
