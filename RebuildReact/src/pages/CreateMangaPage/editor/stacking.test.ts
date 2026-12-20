import type { EditorItem, EditorSpread } from './canvasConvert'
import { canMove, restack, stackPosition } from './stacking'

function item(key: string, zIndex: number, children?: EditorItem[]): EditorItem {
  return { key, type: children ? 'FRAME' : 'IMAGE', materialId: 1, x: 0, y: 0, width: 10, height: 10, zIndex, children }
}

// 右のページ（pages[0]）に a(1)・枠 f(2)、左のページに b(1)。枠の中に c1(1)・c2(2)・c3(3)
// 見開き全体の順番（下から）：a・b（番号が同じなら右のページが先）・f
function spread(): EditorSpread {
  return {
    id: 1,
    pages: [
      { id: 11, items: [item('a', 1), item('f', 2, [item('c1', 1), item('c2', 2), item('c3', 3)])] },
      { id: 12, items: [item('b', 1)] },
    ],
  }
}

// 下から順に「key:番号」で並べる
const order = (s: EditorSpread) =>
  s.pages
    .flatMap((page) => page.items)
    .sort((x, y) => x.zIndex - y.zIndex)
    .map((x) => `${x.key}:${x.zIndex}`)
    .join(' ')

const childOrder = (s: EditorSpread) =>
  [...(s.pages[0].items.find((x) => x.key === 'f')?.children ?? [])]
    .sort((x, y) => x.zIndex - y.zIndex)
    .map((x) => `${x.key}:${x.zIndex}`)
    .join(' ')

describe('stacking', () => {
  test('紙の上の物は、左右のページをまたいで見開き全体で比べ、番号を振り直す', () => {
    expect(stackPosition(spread(), 'a')).toEqual({ index: 0, count: 3 })
    // 番号が同じ a と b も、1つ上へで確実に入れ替わる
    expect(order(restack(spread(), 'a', 'forward'))).toBe('b:1 a:2 f:3')
    expect(order(restack(spread(), 'a', 'front'))).toBe('b:1 f:2 a:3')
    expect(order(restack(spread(), 'f', 'back'))).toBe('f:1 a:2 b:3')
    expect(order(restack(spread(), 'f', 'backward'))).toBe('a:1 f:2 b:3')
  })

  test('枠の中の物は、その枠の中だけで比べる。枠そのものの順番は変えない', () => {
    const moved = restack(spread(), 'c1', 'front')

    expect(childOrder(moved)).toBe('c2:1 c3:2 c1:3')
    expect(order(moved)).toBe(order(spread()))
    expect(childOrder(restack(spread(), 'c3', 'backward'))).toBe('c1:1 c3:2 c2:3')
  })

  test('いちばん上で前へ・いちばん下で後ろへは動かせず、そのまま返す', () => {
    const start = spread()

    expect(canMove(start, 'f', 'forward')).toBe(false)
    expect(canMove(start, 'f', 'front')).toBe(false)
    expect(canMove(start, 'a', 'back')).toBe(false)
    expect(canMove(start, 'c2', 'forward')).toBe(true)
    expect(canMove(start, null, 'forward')).toBe(false)
    expect(restack(start, 'f', 'front')).toBe(start)
    expect(restack(start, 'none', 'front')).toBe(start)
  })
})
