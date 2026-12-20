import type { EditorSpread } from './canvasConvert'
import { clearDraft, loadDraft, saveDraft } from './draftStore'

const spread: EditorSpread = {
  id: 5,
  pages: [
    { id: 51, items: [{ key: 'new-1', type: 'IMAGE', materialId: 9, x: 1, y: 2, width: 3, height: 4, zIndex: 1 }] },
    { id: 52, items: [] },
  ],
}

describe('draftStore', () => {
  beforeEach(() => localStorage.clear())
  afterEach(() => vi.restoreAllMocks())

  test('退避した見開きを、保存の形で読み戻せる', () => {
    expect(saveDraft(1, 7, [spread])).toBe(true)

    expect(loadDraft(1, 7)).toEqual([
      {
        spreadId: 5,
        pages: [
          { pageId: 51, items: [{ type: 'IMAGE', materialId: 9, x: 1, y: 2, width: 3, height: 4, zIndex: 1 }] },
          { pageId: 52, items: [] },
        ],
      },
    ])
  })

  test('ほかの利用者・ほかの漫画の書きかけは読まない', () => {
    saveDraft(1, 7, [spread])

    expect(loadDraft(2, 7)).toBeNull()
    expect(loadDraft(1, 8)).toBeNull()
  })

  test('消したあとは、何も読まない', () => {
    saveDraft(1, 7, [spread])
    clearDraft(1, 7)

    expect(loadDraft(1, 7)).toBeNull()
  })

  test('利用者が分からないとき（ログインの期限切れの直後など）は、読みも書きもしない', () => {
    const unknown = undefined as unknown as number

    expect(saveDraft(unknown, 7, [spread])).toBe(false)
    expect(localStorage.length).toBe(0)
    expect(loadDraft(unknown, 7)).toBeNull()
  })

  test('壊れた中身は、無いものとして扱う', () => {
    localStorage.setItem('mangaDraft:1:7', '{壊れている')

    expect(loadDraft(1, 7)).toBeNull()
  })

  test('端末に書き込めないときは false を返し、画面は止めない', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError')
    })

    expect(saveDraft(1, 7, [spread])).toBe(false)
  })
})
