import type { MangaSpread } from '../../../types/Manga'
import {
  type EditorSpread,
  PAGE_WIDTH,
  frameAt,
  fromApiSpread,
  fromItemInputs,
  initialImageSize,
  pageOffsetX,
  toCanvasItems,
  toPagePosition,
  toSpreadItemsInput,
} from './canvasConvert'

const apiSpread: MangaSpread = {
  id: 5,
  pages: [
    {
      id: 51,
      items: [
        { id: 1, type: 'IMAGE', materialId: 9, x: 10, y: 20, width: 100, height: 200, zIndex: 2 },
        {
          id: 2,
          type: 'FRAME',
          x: 0,
          y: 0,
          width: 500,
          height: 400,
          zIndex: 1,
          children: [{ id: 3, type: 'IMAGE', materialId: 9, x: 5, y: 5, width: 50, height: 50, zIndex: 1 }],
        },
      ],
    },
    { id: 52, items: [{ id: 4, type: 'IMAGE', materialId: 8, x: 30, y: 40, width: 60, height: 60, zIndex: 1 }] },
  ],
}

describe('canvasConvert', () => {
  test('1ページ目は右、2ページ目は左に並べる（右から読む）', () => {
    expect(pageOffsetX(0)).toBe(PAGE_WIDTH)
    expect(pageOffsetX(1)).toBe(0)
  })

  test('物の中心があるページに所属させ、そのページの上の位置に直す', () => {
    // 中心 x = 950 + 50 = 1000 → 右のページ（1ページ目）
    expect(toPagePosition(950, 30, 100)).toEqual({ pageIndex: 0, x: -50, y: 30 })
    // 中心 x = 940 + 50 = 990 → 左のページ（2ページ目）
    expect(toPagePosition(940, 30, 100)).toEqual({ pageIndex: 1, x: 940, y: 30 })
  })

  test('API の形から画面の形にし、保存の形に戻すと、ID 以外は元と同じになる', () => {
    const editor = fromApiSpread(apiSpread)

    expect(editor.pages[0].items[0].key).toBe('id-1')
    expect(editor.pages[0].items[1].children?.[0].key).toBe('id-3')

    const input = toSpreadItemsInput(editor)
    expect(input.pages.map((page) => page.pageId)).toEqual([51, 52])
    expect(input.pages[0].items[0]).toEqual({ type: 'IMAGE', materialId: 9, x: 10, y: 20, width: 100, height: 200, zIndex: 2 })
    expect(input.pages[0].items[1].children).toEqual([
      { type: 'IMAGE', materialId: 9, x: 5, y: 5, width: 50, height: 50, zIndex: 1 },
    ])
    expect(JSON.stringify(input)).not.toContain('"id"')
    expect(JSON.stringify(input)).not.toContain('"key"')
  })

  test('退避した配置を戻すと、子にも新しい名前が付き、名前が重ならない', () => {
    let n = 0
    const items = fromItemInputs(toSpreadItemsInput(fromApiSpread(apiSpread)).pages[0].items, () => `new-${++n}`)

    const keys = [...items.map((item) => item.key), ...(items[1].children ?? []).map((child) => child.key)]
    expect(keys).toHaveLength(3)
    expect(new Set(keys).size).toBe(3)
    expect(keys.every((key) => key.startsWith('new-'))).toBe(true)
  })

  test('キャンバスでは重なり順に並べ、見開きの上の位置を持つ', () => {
    const items = toCanvasItems(fromApiSpread(apiSpread))

    expect(items.map((item) => item.key)).toEqual(['id-2', 'id-4', 'id-1'])
    expect(items.find((item) => item.key === 'id-1')?.spreadX).toBe(PAGE_WIDTH + 10)
    expect(items.find((item) => item.key === 'id-4')?.spreadX).toBe(30)
  })

  test('はじめて置く素材は、縦横の比率を保って長い辺を400にする', () => {
    expect(initialImageSize(800, 400)).toEqual({ width: 400, height: 200 })
    expect(initialImageSize(100, 200)).toEqual({ width: 200, height: 400 })
    // 大きさが分からないとき（読み込み前など）は正方形
    expect(initialImageSize(0, 0)).toEqual({ width: 400, height: 400 })
  })

  test('点にあるコマ枠は、重なっていればいちばん手前の物を返す', () => {
    const framed: EditorSpread = {
      id: 1,
      pages: [
        {
          id: 11,
          items: [
            { key: 'low', type: 'FRAME', x: 0, y: 0, width: 500, height: 500, zIndex: 1 },
            { key: 'high', type: 'FRAME', x: 100, y: 100, width: 100, height: 100, zIndex: 2 },
          ],
        },
        { id: 12, items: [] },
      ],
    }

    expect(frameAt(framed, PAGE_WIDTH + 150, 150)?.key).toBe('high')
    expect(frameAt(framed, PAGE_WIDTH + 400, 400)?.key).toBe('low')
    expect(frameAt(framed, 400, 400)).toBeNull()
  })
})
