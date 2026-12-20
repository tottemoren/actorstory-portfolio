import type { EditorSpread } from './canvasConvert'
import { withoutMissingMaterials } from './missingMaterials'

const spread: EditorSpread = {
  id: 1,
  pages: [
    {
      id: 11,
      items: [
        { key: 'a', type: 'IMAGE', materialId: 9, x: 0, y: 0, width: 10, height: 10, zIndex: 1 },
        {
          key: 'f',
          type: 'FRAME',
          x: 0,
          y: 0,
          width: 500,
          height: 500,
          zIndex: 2,
          children: [
            { key: 'b', type: 'IMAGE', materialId: 8, x: 0, y: 0, width: 10, height: 10, zIndex: 1 },
            { key: 'c', type: 'BALLOON', text: 'やあ', x: 0, y: 0, width: 10, height: 10, zIndex: 2 },
          ],
        },
      ],
    },
    { id: 12, items: [] },
  ],
}

describe('withoutMissingMaterials', () => {
  test('どの素材も残っていれば、同じ見開きをそのまま返す', () => {
    expect(withoutMissingMaterials(spread, new Set([8, 9]))).toBe(spread)
  })

  test('消された素材の配置だけを外し、コマ枠・吹き出しは残す（枠の中も）', () => {
    const result = withoutMissingMaterials(spread, new Set([9]))

    const page = result.pages[0]
    expect(page.items.map((item) => item.key)).toEqual(['a', 'f'])
    expect(page.items[1].children?.map((item) => item.key)).toEqual(['c'])
    expect(result.pages[1]).toBe(spread.pages[1])
  })

  test('紙の上の素材も外す', () => {
    const result = withoutMissingMaterials(spread, new Set([8]))

    expect(result.pages[0].items.map((item) => item.key)).toEqual(['f'])
  })
})
