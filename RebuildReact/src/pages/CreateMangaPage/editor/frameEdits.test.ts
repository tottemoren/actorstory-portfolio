import { BASE_FRAME, type EditorItem, type EditorSpread } from './canvasConvert'
import {
  DEFAULT_FRAME_GAPS,
  deleteItem,
  locate,
  moveItem,
  needsBaseFrames,
  placeBaseFrames,
  placeItem,
  planSplit,
  splitBand,
  releaseFromFrame,
  splitFrame,
  updateItem,
} from './frameEdits'

// 1ページ目（右。見開きの左上から x が 1000〜2000）に、コマ枠を1つ置いた見開き。
// 枠は見開きの上で x 1100〜1500・y 100〜400。枠の中に素材が1つある
function spreadWithFrame(): EditorSpread {
  const frame: EditorItem = {
    key: 'frame',
    type: 'FRAME',
    x: 100,
    y: 100,
    width: 400,
    height: 300,
    zIndex: 1,
    children: [{ key: 'child', type: 'IMAGE', materialId: 9, x: 10, y: 20, width: 100, height: 100, zIndex: 1 }],
  }
  return { id: 1, pages: [{ id: 11, items: [frame] }, { id: 12, items: [] }] }
}

function image(key: string): EditorItem {
  return { key, type: 'IMAGE', materialId: 5, x: 0, y: 0, width: 0, height: 0, zIndex: 0 }
}

const rect = (spreadX: number, spreadY: number, width = 100, height = 100) => ({ spreadX, spreadY, width, height })

describe('frameEdits', () => {
  test('手を離した位置が枠の上なら、素材を枠に入れ、座標を枠の左上からにする', () => {
    const placed = placeItem(spreadWithFrame(), image('new'), rect(1150, 150), { x: 1200, y: 200, outsideFrames: false })

    const found = locate(placed, 'new')
    expect(found?.frame?.key).toBe('frame')
    expect(found?.item).toMatchObject({ x: 50, y: 50, zIndex: 2 })
  })

  test('絵の中心が枠の外でも、手を離した位置が枠の上なら入る（大きな絵の端だけを枠に収めるため）', () => {
    // 絵は x 600〜1200 で、中心（900）は枠の外（しかも左のページ）。手は枠の中（1150, 150）で離した
    const placed = placeItem(spreadWithFrame(), image('big'), rect(600, 120, 600, 400), { x: 1150, y: 150, outsideFrames: false })

    const found = locate(placed, 'big')
    expect(found?.frame?.key).toBe('frame')
    expect(found?.item).toMatchObject({ x: -500, y: 20 })
  })

  test('Option（Alt）を押して離すと、枠の上でも枠に入れない', () => {
    const placed = placeItem(spreadWithFrame(), image('new'), rect(1150, 150), { x: 1200, y: 200, outsideFrames: true })

    const found = locate(placed, 'new')
    expect(found?.frame).toBeNull()
    expect(found?.item).toMatchObject({ x: 150, y: 150, zIndex: 2 })
  })

  test('枠の中の素材を枠の外で離すと、枠から出て、紙の上の位置のままページに置く', () => {
    const moved = moveItem(spreadWithFrame(), 'child', rect(1600, 500), { x: 1650, y: 550, outsideFrames: false })

    const found = locate(moved, 'child')
    expect(found?.frame).toBeNull()
    expect(found?.pageIndex).toBe(0)
    expect(found?.item).toMatchObject({ x: 600, y: 500, zIndex: 2 })
    expect(locate(moved, 'frame')?.item.children).toEqual([])
  })

  test('ページに置いた素材を枠の上で離すと、枠に入る', () => {
    const start = placeItem(spreadWithFrame(), image('loose'), rect(1600, 500))
    const moved = moveItem(start, 'loose', rect(1300, 200), { x: 1350, y: 250, outsideFrames: false })

    expect(locate(moved, 'loose')).toMatchObject({ frame: { key: 'frame' }, item: { x: 200, y: 100 } })
  })

  test('大きさを変えただけ（drop が無い）なら、入っている枠のまま', () => {
    const resized = moveItem(spreadWithFrame(), 'child', rect(1300, 300, 300, 300))

    expect(locate(resized, 'child')).toMatchObject({ frame: { key: 'frame' }, item: { x: 200, y: 200, width: 300 } })
  })

  test('枠を動かすと、中の素材も一緒に動く（中の座標は変わらない）', () => {
    const moved = moveItem(spreadWithFrame(), 'frame', rect(1200, 150, 400, 300), { x: 0, y: 0, outsideFrames: false })

    expect(locate(moved, 'frame')?.item).toMatchObject({ x: 200, y: 150 })
    expect(locate(moved, 'child')?.item).toMatchObject({ x: 10, y: 20 })
  })

  test('枠の大きさを変えても、中の素材の紙の上の位置と大きさは変えない（見える範囲だけが変わる）', () => {
    // 左の辺を 50 右へ寄せて、幅を 50 狭める
    const resized = moveItem(spreadWithFrame(), 'frame', rect(1150, 100, 350, 300))

    expect(locate(resized, 'frame')?.item).toMatchObject({ x: 150, width: 350 })
    expect(locate(resized, 'child')?.item).toMatchObject({ x: -40, y: 20, width: 100 })
  })

  test('「枠から出す」：紙の上の位置はそのままで、枠より手前に重ねる', () => {
    const released = releaseFromFrame(spreadWithFrame(), 'child')

    const found = locate(released, 'child')
    expect(found?.frame).toBeNull()
    expect(found?.item).toMatchObject({ x: 110, y: 120, zIndex: 2 })
  })

  test('枠を消すと、中の素材も一緒に消える。枠の中の素材だけを消すこともできる', () => {
    expect(locate(deleteItem(spreadWithFrame(), 'frame'), 'child')).toBeNull()

    const childDeleted = deleteItem(spreadWithFrame(), 'child')
    expect(locate(childDeleted, 'frame')?.item.children).toEqual([])
  })

  test('基本枠は、コマ枠が無いページにだけ置き、今ある物を隠さないよう、いちばん下に重ねる', () => {
    const start = placeItem(spreadWithFrame(), image('left'), rect(200, 200))
    expect(needsBaseFrames(start)).toBe(true)

    let n = 0
    const framed = placeBaseFrames(start, () => `base-${n++}`)

    expect(framed.pages[0].items.filter((item) => item.type === 'FRAME')).toHaveLength(1)
    expect(framed.pages[1].items[0]).toMatchObject({ key: 'base-0', type: 'FRAME', ...BASE_FRAME, zIndex: 0 })
    expect(needsBaseFrames(framed)).toBe(false)
    expect(placeBaseFrames(framed, () => 'x')).toBe(framed)
  })

  test('左のページ（2ページ目）の枠に入れたときも、座標はそのページの枠の左上から', () => {
    let n = 0
    const framed = placeBaseFrames({ id: 1, pages: [{ id: 11, items: [] }, { id: 12, items: [] }] }, () => `b${n++}`)
    const placed = placeItem(framed, image('p'), rect(200, 300), { x: 250, y: 350, outsideFrames: false })

    expect(locate(placed, 'p')).toMatchObject({ pageIndex: 1, frame: { key: 'b1' }, item: { x: 110, y: 190 } })
  })

  describe('吹き出し', () => {
    function balloon(key: string): EditorItem {
      return { key, type: 'BALLOON', text: '', writingDirection: 'VERTICAL', x: 0, y: 0, width: 0, height: 0, zIndex: 0 }
    }

    test('素材と同じく、枠の上で離すと枠に入り、Option を押していれば枠の線をまたいで置ける（M17）', () => {
      const inFrame = placeItem(spreadWithFrame(), balloon('b'), rect(1150, 150), { x: 1200, y: 200, outsideFrames: false })
      expect(locate(inFrame, 'b')).toMatchObject({ frame: { key: 'frame' }, item: { x: 50, y: 50 } })

      const over = placeItem(spreadWithFrame(), balloon('b'), rect(1450, 150), { x: 1500, y: 200, outsideFrames: true })
      expect(locate(over, 'b')).toMatchObject({ frame: null, item: { x: 450, y: 150 } })
    })

    test('ページに置いた吹き出しを枠の上へ運ぶと枠に入り、枠の外へ運ぶと出る', () => {
      const start = placeItem(spreadWithFrame(), balloon('b'), rect(1600, 500))
      const entered = moveItem(start, 'b', rect(1200, 200), { x: 1250, y: 250, outsideFrames: false })
      expect(locate(entered, 'b')?.frame?.key).toBe('frame')

      const left = moveItem(entered, 'b', rect(1600, 500), { x: 1650, y: 550, outsideFrames: false })
      expect(locate(left, 'b')?.frame).toBeNull()
    })

    test('文字や書き方は、位置を変えずに変えられる。枠の中の吹き出しも変えられる', () => {
      const inFrame = placeItem(spreadWithFrame(), balloon('b'), rect(1150, 150), { x: 1200, y: 200, outsideFrames: false })
      const updated = updateItem(inFrame, 'b', { text: '行こう', writingDirection: 'HORIZONTAL' })

      expect(locate(updated, 'b')?.item).toMatchObject({ text: '行こう', writingDirection: 'HORIZONTAL', x: 50, y: 50 })
      expect(locate(updated, 'child')?.item).toEqual(locate(inFrame, 'child')?.item)
      expect(updateItem(inFrame, 'none', { text: 'x' })).toBe(inFrame)
    })
  })

  describe('区切る', () => {
    const gaps = { horizontal: 10, vertical: 20 }
    let n = 0
    const newKey = () => `split-${n++}`

    test('横に近い線は上下に、縦に近い線は左右に分ける。線の真ん中がある枠を区切る', () => {
      // 枠は見開きの上で x 1100〜1500・y 100〜400。枠の外から外へ引いてもよい
      expect(planSplit(spreadWithFrame(), { x: 1050, y: 250 }, { x: 1550, y: 260 }, gaps)).toEqual({
        frameKey: 'frame',
        direction: 'horizontal',
        at: 255,
      })
      expect(planSplit(spreadWithFrame(), { x: 1300, y: 50 }, { x: 1310, y: 450 }, gaps)).toMatchObject({
        direction: 'vertical',
        at: 1305,
      })
    })

    test('区切る前に見せる帯は、隙間の太さで枠を横切る。区切れないときは出さない', () => {
      expect(splitBand(spreadWithFrame(), { x: 1050, y: 250 }, { x: 1550, y: 260 }, gaps)).toEqual({
        x: 1100,
        y: 245,
        width: 400,
        height: 20,
      })
      expect(splitBand(spreadWithFrame(), { x: 1300, y: 50 }, { x: 1310, y: 450 }, { horizontal: 0, vertical: 0 })).toEqual({
        x: 1304,
        y: 100,
        width: 2,
        height: 300,
      })
      expect(splitBand(spreadWithFrame(), { x: 100, y: 250 }, { x: 600, y: 250 }, gaps)).toBeNull()
    })

    test('線の真ん中が枠の上に無いとき、分けた枠が細くなりすぎるとき、線が短すぎる（クリックしただけの）ときは区切らない', () => {
      expect(planSplit(spreadWithFrame(), { x: 1300, y: 250 }, { x: 1300, y: 250 }, gaps)).toBeNull()
      expect(planSplit(spreadWithFrame(), { x: 1300, y: 250 }, { x: 1310, y: 252 }, gaps)).toBeNull()
      expect(planSplit(spreadWithFrame(), { x: 100, y: 250 }, { x: 600, y: 250 }, gaps)).toBeNull()
      // 上の辺から 30 の所：上の枠が 30 - 隙間の半分 = 20 になり、40 より細い
      expect(planSplit(spreadWithFrame(), { x: 1100, y: 130 }, { x: 1500, y: 130 }, gaps)).toBeNull()
    })

    test('上下に分けると、上下の隙間を空けて2つの枠になる。中の素材は中心がある方の枠へ移る', () => {
      const plan = planSplit(spreadWithFrame(), { x: 1100, y: 250 }, { x: 1500, y: 250 }, gaps)!
      const split = splitFrame(spreadWithFrame(), plan, gaps, newKey)

      const frames = split.pages[0].items
      expect(frames).toHaveLength(2)
      expect(frames[0]).toMatchObject({ key: 'frame', x: 100, y: 100, width: 400, height: 140 })
      expect(frames[1]).toMatchObject({ type: 'FRAME', x: 100, y: 260, width: 400, height: 140, zIndex: 1 })
      // 素材（見開きの上で y 120〜220、中心 170）は上の枠に残る
      expect(frames[0].children).toHaveLength(1)
      expect(frames[1].children).toEqual([])
    })

    test('左右に分けると、左右の隙間を空ける。右の枠へ移った素材は、その枠の左上からの座標に直す', () => {
      // 素材は見開きの上で x 1110〜1210（中心 1160）。x 1150 で区切ると、右の枠へ移る
      const plan = planSplit(spreadWithFrame(), { x: 1150, y: 110 }, { x: 1150, y: 390 }, gaps)!
      const split = splitFrame(spreadWithFrame(), plan, gaps, newKey)

      const [left, right] = split.pages[0].items
      expect(left).toMatchObject({ x: 100, width: 45, children: [] })
      expect(right).toMatchObject({ x: 155, width: 345 })
      expect(right.children?.[0]).toMatchObject({ key: 'child', x: -45, y: 20 })
    })

    test('区切った枠を、さらに区切れる（基本枠からコマ割りを進める）', () => {
      let spread = placeBaseFrames({ id: 1, pages: [{ id: 11, items: [] }, { id: 12, items: [] }] }, newKey)
      const first = planSplit(spread, { x: 1000, y: 700 }, { x: 2000, y: 700 }, DEFAULT_FRAME_GAPS)!
      spread = splitFrame(spread, first, DEFAULT_FRAME_GAPS, newKey)
      const second = planSplit(spread, { x: 1500, y: 110 }, { x: 1500, y: 650 }, DEFAULT_FRAME_GAPS)!
      spread = splitFrame(spread, second, DEFAULT_FRAME_GAPS, newKey)

      expect(spread.pages[0].items.filter((item) => item.type === 'FRAME')).toHaveLength(3)
      expect(spread.pages[1].items).toHaveLength(1)
    })
  })
})
