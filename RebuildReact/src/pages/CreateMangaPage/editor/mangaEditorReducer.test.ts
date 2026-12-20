import type { MangaDetail, MangaSpread } from '../../../types/Manga'
import { PAGE_WIDTH } from './canvasConvert'
import {
  type EditorState,
  MAX_HISTORY,
  dirtySpreads,
  initialEditorState,
  isDirty,
  mangaEditorReducer as reduce,
} from './mangaEditorReducer'

function spread(id: number, items: MangaSpread['pages'][number]['items'] = []): MangaSpread {
  return { id, pages: [{ id: id * 10 + 1, items }, { id: id * 10 + 2, items: [] }] }
}

const manga: MangaDetail = {
  id: 7,
  title: '最初の漫画',
  updatedAt: '2026-11-16T00:00:00Z',
  board: { id: 3, title: 'ボード', stories: [{ id: 2, title: 'ストーリー' }] },
  episodes: [
    {
      id: 4,
      spreads: [
        spread(1, [{ id: 100, type: 'IMAGE', materialId: 9, x: 10, y: 10, width: 100, height: 100, zIndex: 1 }]),
        spread(2),
      ],
    },
  ],
}

function loaded(): EditorState {
  return reduce(initialEditorState, { type: 'loaded', manga })
}

function place(state: EditorState, spreadX = PAGE_WIDTH + 100): EditorState {
  return reduce(state, { type: 'imagePlaced', materialId: 9, spreadX, spreadY: 50, width: 200, height: 100 })
}

describe('mangaEditorReducer', () => {
  test('読み込むと、1つ目の見開きを表示し、保存していない変更は無い', () => {
    const state = loaded()

    expect(state.mangaId).toBe(7)
    expect(state.episodeId).toBe(4)
    expect(state.stories).toEqual([{ id: 2, title: 'ストーリー' }])
    expect(state.currentSpreadId).toBe(1)
    expect(dirtySpreads(state)).toEqual([])
  })

  test('素材を置くと、所属するページのいちばん上に入り、選ばれた状態になる', () => {
    const state = place(loaded())
    const items = state.spreads[0].pages[0].items

    expect(items).toHaveLength(2)
    expect(items[1]).toMatchObject({ type: 'IMAGE', materialId: 9, x: 100, y: 50, zIndex: 2 })
    expect(state.selectedKey).toBe(items[1].key)
    expect(isDirty(state, 1)).toBe(true)
    expect(isDirty(state, 2)).toBe(false)
  })

  test('左のページに置くと、2ページ目に入る', () => {
    const state = place(loaded(), 100)

    expect(state.spreads[0].pages[1].items).toHaveLength(1)
    expect(state.spreads[0].pages[1].items[0]).toMatchObject({ x: 100, zIndex: 1 })
  })

  test('動かして中心が反対のページに移ると、そのページへ所属を移す', () => {
    const state = reduce(loaded(), {
      type: 'itemTransformed',
      key: 'id-100',
      spreadX: 300,
      spreadY: 20,
      width: 100,
      height: 100,
    })

    expect(state.spreads[0].pages[0].items).toHaveLength(0)
    expect(state.spreads[0].pages[1].items[0]).toMatchObject({ key: 'id-100', x: 300, y: 20, zIndex: 1 })
  })

  test('同じページの中で大きさを変えると、位置と大きさだけが変わる', () => {
    const state = reduce(loaded(), {
      type: 'itemTransformed',
      key: 'id-100',
      spreadX: PAGE_WIDTH + 20,
      spreadY: 30,
      width: 150,
      height: 150,
    })

    expect(state.spreads[0].pages[0].items[0]).toMatchObject({ x: 20, y: 30, width: 150, height: 150, zIndex: 1 })
  })

  test('消すと、選ぶのもやめる。無い物を消しても何も変わらない', () => {
    const selected = reduce(loaded(), { type: 'selected', key: 'id-100' })
    const state = reduce(selected, { type: 'itemDeleted', key: 'id-100' })

    expect(state.spreads[0].pages[0].items).toHaveLength(0)
    expect(state.selectedKey).toBeNull()
    expect(reduce(state, { type: 'itemDeleted', key: 'nothing' })).toBe(state)
  })

  test('元に戻すと1つ前の形になり、履歴は20回までしか持たない', () => {
    let state = loaded()
    for (let i = 0; i < MAX_HISTORY + 5; i++) {
      state = place(state)
    }
    expect(state.history).toHaveLength(MAX_HISTORY)

    const before = state.spreads[0].pages[0].items.length
    state = reduce(state, { type: 'undone' })
    expect(state.spreads[0].pages[0].items).toHaveLength(before - 1)
    expect(state.history).toHaveLength(MAX_HISTORY - 1)
  })

  test('保存したあとに元に戻すと、「保存していない」になる', () => {
    const placed = place(loaded())
    const saved = reduce(placed, { type: 'spreadSaved', spread: spread(1), revision: placed.revisions[1] })
    expect(isDirty(saved, 1)).toBe(false)

    const undone = reduce(saved, { type: 'undone' })
    expect(isDirty(undone, 1)).toBe(true)
  })

  test('保存の返事が来る前に編集していたら、編集した内容を残し「保存していない」のままにする', () => {
    const placed = place(loaded())
    const revisionAtSave = placed.revisions[1]
    const editedMeanwhile = place(placed)

    const state = reduce(editedMeanwhile, { type: 'spreadSaved', spread: spread(1), revision: revisionAtSave })

    expect(state).toBe(editedMeanwhile)
    expect(isDirty(state, 1)).toBe(true)
  })

  test('保存できたら、サーバーの形に置き換えて「保存済み」にする', () => {
    const placed = place(loaded())
    const fromServer = spread(1, [{ id: 200, type: 'IMAGE', materialId: 9, x: 1, y: 1, width: 1, height: 1, zIndex: 1 }])

    const state = reduce(placed, { type: 'spreadSaved', spread: fromServer, revision: placed.revisions[1] })

    expect(state.spreads[0].pages[0].items.map((item) => item.key)).toEqual(['id-200'])
    expect(state.selectedKey).toBeNull()
    expect(dirtySpreads(state)).toEqual([])
  })

  test('見開きを足す・消すと表示を移し、履歴を消す（消した見開きが元に戻すで戻らないように）', () => {
    const edited = place(loaded())
    const added = reduce(edited, { type: 'spreadAdded', spread: spread(3) })
    expect(added.currentSpreadId).toBe(3)
    expect(added.history).toEqual([])

    const removed = reduce(added, { type: 'spreadRemoved', spreadId: 3 })
    expect(removed.spreads.map((s) => s.id)).toEqual([1, 2])
    expect(removed.currentSpreadId).toBe(2)
  })

  test('並べ替えは、サーバーが返した順にする', () => {
    const state = reduce(loaded(), { type: 'spreadsReordered', episode: { id: 4, spreads: [spread(2), spread(1)] } })

    expect(state.spreads.map((s) => s.id)).toEqual([2, 1])
  })

  test('書きかけを戻すと、ページが合う見開きだけに当て、「保存していない」にする', () => {
    const state = reduce(loaded(), {
      type: 'draftRestored',
      spreads: [
        {
          spreadId: 1,
          pages: [
            { pageId: 11, items: [{ type: 'IMAGE', materialId: 8, x: 5, y: 5, width: 10, height: 10, zIndex: 1 }] },
            { pageId: 12, items: [] },
          ],
        },
        // ページが変わっている（ほかの端末で消して作り直したなど）見開きには当てない
        { spreadId: 2, pages: [{ pageId: 999, items: [] }, { pageId: 22, items: [] }] },
      ],
    })

    expect(state.spreads[0].pages[0].items[0]).toMatchObject({ materialId: 8 })
    expect(state.spreads[0].pages[0].items[0].key).toMatch(/^new-/)
    expect(isDirty(state, 1)).toBe(true)
    expect(isDirty(state, 2)).toBe(false)
  })

  test('基本枠を置く・素材を枠に入れる・枠から出す、はどれも「元に戻す」で戻せ、「保存していない」になる', () => {
    let state = reduce(loaded(), { type: 'spreadShown', spreadId: 2 })
    state = reduce(state, { type: 'baseFramesPlaced' })
    expect(state.spreads[1].pages.map((page) => page.items.map((item) => item.type))).toEqual([['FRAME'], ['FRAME']])
    expect(isDirty(state, 2)).toBe(true)

    // 右のページ（1ページ目）の基本枠の上で離す
    state = reduce(state, {
      type: 'imagePlaced',
      materialId: 9,
      spreadX: PAGE_WIDTH + 200,
      spreadY: 300,
      width: 100,
      height: 100,
      drop: { x: PAGE_WIDTH + 250, y: 350, outsideFrames: false },
    })
    const key = state.selectedKey as string
    expect(state.spreads[1].pages[0].items[0].children?.[0]).toMatchObject({ key, x: 110, y: 190 })

    state = reduce(state, { type: 'itemReleased', key })
    expect(state.spreads[1].pages[0].items.map((item) => item.type)).toEqual(['FRAME', 'IMAGE'])
    expect(state.selectedKey).toBe(key)

    state = reduce(state, { type: 'undone' })
    expect(state.spreads[1].pages[0].items[0].children).toHaveLength(1)
  })

  test('区切ると枠が2つになり、「元に戻す」で1つに戻る', () => {
    let state = reduce(loaded(), { type: 'spreadShown', spreadId: 2 })
    state = reduce(state, { type: 'baseFramesPlaced' })
    const gaps = { horizontal: 16, vertical: 32 }

    state = reduce(state, { type: 'frameSplit', start: { x: PAGE_WIDTH, y: 700 }, end: { x: PAGE_WIDTH * 2, y: 700 }, gaps })
    expect(state.spreads[1].pages[0].items).toHaveLength(2)

    // 枠の無い所で引いても、何も変わらない
    expect(reduce(state, { type: 'frameSplit', start: { x: 0, y: 5 }, end: { x: 900, y: 5 }, gaps })).toBe(state)

    state = reduce(state, { type: 'undone' })
    expect(state.spreads[1].pages[0].items).toHaveLength(1)
  })

  describe('吹き出し', () => {
    function addBalloon(state: EditorState): EditorState {
      return reduce(state, { type: 'balloonAdded', spreadX: 1380, spreadY: 527, width: 240, height: 360 })
    }

    test('吹き出しを置くと、縦書きの空の吹き出しが選ばれ、文字の入力が始まる', () => {
      const state = addBalloon(loaded())
      const balloon = state.spreads[0].pages[0].items[1]

      expect(balloon).toMatchObject({ type: 'BALLOON', text: '', writingDirection: 'VERTICAL', x: 380, y: 527 })
      expect(state.selectedKey).toBe(balloon.key)
      expect(state.editingKey).toBe(balloon.key)
    })

    test('ボードの最初のストーリーが横書きなら、横書きの吹き出しを置く', () => {
      const horizontal = { ...loaded(), stories: [{ id: 2, title: 'ストーリー', writingDirection: 'HORIZONTAL' as const }] }
      const state = addBalloon(horizontal)

      expect(state.spreads[0].pages[0].items[1].writingDirection).toBe('HORIZONTAL')
    })

    test('白紙ボードの文を貼ると、空の吹き出しには入れ、文がある吹き出しには改行して後ろに足す。1回ずつ元に戻せる', () => {
      const added = addBalloon(loaded())
      const key = added.editingKey!
      const empty = reduce(added, { type: 'balloonTextChanged', key, text: '' })

      const first = reduce(empty, { type: 'balloonTextPasted', key, text: '行こう' })
      expect(first.spreads[0].pages[0].items[1].text).toBe('行こう')
      expect(first.selectedKey).toBe(key)
      expect(first.editingKey).toBeNull()

      const second = reduce(first, { type: 'balloonTextPasted', key, text: 'うん' })
      expect(second.spreads[0].pages[0].items[1].text).toBe('行こう\nうん')
      // 書き方は吹き出しのまま
      expect(second.spreads[0].pages[0].items[1].writingDirection).toBe('VERTICAL')

      const undone = reduce(second, { type: 'undone' })
      expect(undone.spreads[0].pages[0].items[1].text).toBe('行こう')
    })

    test('文を入れた吹き出しを置くと、入力は始めず、選んだ状態にする', () => {
      const state = reduce(loaded(), {
        type: 'balloonAdded', spreadX: 1380, spreadY: 527, width: 240, height: 360, text: 'また明日ね',
      })
      const balloon = state.spreads[0].pages[0].items[1]
      expect(balloon).toMatchObject({ type: 'BALLOON', text: 'また明日ね' })
      expect(state.selectedKey).toBe(balloon.key)
      expect(state.editingKey).toBeNull()
    })

    test('吹き出しでない物に貼ろうとしても、何も変わらない', () => {
      const state = loaded()
      const frameKey = state.spreads[0].pages[0].items[0].key
      expect(reduce(state, { type: 'balloonTextPasted', key: frameKey, text: 'あ' })).toBe(state)
    })

    test('文字の入力を終えると、文字が変わったときだけ履歴に積む。入力は終わる', () => {
      const added = addBalloon(loaded())
      const key = added.editingKey!

      const typed = reduce(added, { type: 'balloonTextChanged', key, text: '行こう' })
      expect(typed.spreads[0].pages[0].items[1].text).toBe('行こう')
      expect(typed.history).toHaveLength(added.history.length + 1)
      expect(typed.editingKey).toBeNull()

      const again = reduce(reduce(typed, { type: 'balloonEditStarted', key }), { type: 'balloonTextChanged', key, text: '行こう' })
      expect(again.history).toHaveLength(typed.history.length)
      expect(again.editingKey).toBeNull()
    })

    test('縦書き・横書きを切り替えられ、元に戻せる。元に戻すと入力も終わる', () => {
      const added = addBalloon(loaded())
      const key = added.selectedKey!

      const toggled = reduce(added, { type: 'balloonDirectionToggled', key })
      expect(toggled.spreads[0].pages[0].items[1].writingDirection).toBe('HORIZONTAL')
      expect(reduce(toggled, { type: 'balloonDirectionToggled', key }).spreads[0].pages[0].items[1].writingDirection).toBe(
        'VERTICAL'
      )

      const undone = reduce(toggled, { type: 'undone' })
      expect(undone.spreads[0].pages[0].items[1].writingDirection).toBe('VERTICAL')
      expect(undone.editingKey).toBeNull()
    })

    test('素材は縦書き・横書きを切り替えない', () => {
      const state = loaded()
      expect(reduce(state, { type: 'balloonDirectionToggled', key: 'id-100' })).toBe(state)
    })

    test('ほかの物を選んでも、入力はすぐには終わらない（入力欄から離れたときに文字を伝えて終える）', () => {
      const added = addBalloon(loaded())
      const selected = reduce(added, { type: 'selected', key: 'id-100' })
      expect(selected.editingKey).toBe(added.editingKey)
    })

    test('文字を入力している最中に保存が終わっても、画面の内容は置き換えない（打っている文字を失わない）', () => {
      const added = addBalloon(loaded())
      const saved = reduce(added, { type: 'spreadSaved', spread: spread(1), revision: added.revisions[1] })
      expect(saved).toBe(added)
    })
  })

  test('重ね順を変えると、履歴に積み、元に戻せる', () => {
    const placed = place(loaded())
    const key = placed.selectedKey!

    const back = reduce(placed, { type: 'itemRestacked', key, move: 'back' })
    const items = back.spreads[0].pages[0].items
    expect(items.find((x) => x.key === key)?.zIndex).toBe(1)
    expect(items.find((x) => x.key === 'id-100')?.zIndex).toBe(2)
    expect(back.history).toHaveLength(placed.history.length + 1)

    expect(reduce(back, { type: 'undone' }).spreads).toBe(placed.spreads)
    // いちばん上で「前面へ」は何も変えない
    expect(reduce(placed, { type: 'itemRestacked', key, move: 'forward' })).toBe(placed)
  })

  describe('消された素材を外す（missingMaterialsRemoved）', () => {
    test('残っている素材だけなら、何も変えない', () => {
      const state = loaded()

      expect(reduce(state, { type: 'missingMaterialsRemoved', knownMaterialIds: [9] })).toBe(state)
    })

    test('消された素材の配置を外し、その見開きを「保存していない」にして、履歴を消す', () => {
      const state = place(loaded())

      const next = reduce(state, { type: 'missingMaterialsRemoved', knownMaterialIds: [] })

      expect(next.spreads[0].pages.flatMap((page) => page.items)).toEqual([])
      expect(isDirty(next, 1)).toBe(true)
      expect(isDirty(next, 2)).toBe(false)
      expect(next.history).toEqual([])
      expect(next.selectedKey).toBeNull()
      expect(next.missingMaterialsNotice).toBe(true)
      expect(reduce(next, { type: 'missingMaterialsNoticeClosed' }).missingMaterialsNotice).toBe(false)
    })
  })
})
