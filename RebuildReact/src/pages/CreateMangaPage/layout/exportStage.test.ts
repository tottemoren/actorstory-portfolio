import type Konva from 'konva'
import { ExportError, IMAGE_LOADING, UI_ONLY, exportStage } from './exportStage'

// Konva の Stage の代わり：書き出しに使う働き（find・toCanvas）だけを持つ
function fakeStage({ loading = 0, toCanvas }: { loading?: number; toCanvas: (config: unknown) => HTMLCanvasElement }) {
  const ui = [true, false].map((visible) => {
    const node = { shown: visible, visible: () => node.shown, hide: () => (node.shown = false), show: () => (node.shown = true) }
    return node
  })
  const stage = {
    find: (selector: string) => (selector === `.${UI_ONLY}` ? ui : selector === `.${IMAGE_LOADING}` ? Array(loading).fill({}) : []),
    toCanvas,
  }
  return { stage: stage as unknown as Konva.Stage, ui }
}

function canvasWith(blob: Blob | null): HTMLCanvasElement {
  return { toBlob: (callback: (b: Blob | null) => void) => callback(blob) } as unknown as HTMLCanvasElement
}

describe('exportStage', () => {
  test('画面だけの印を、写し取る間だけ隠して、画面の倍率によらず見開き 4000×2828 の割合で撮る', async () => {
    const png = new Blob(['png'], { type: 'image/png' })
    let hiddenWhileDrawing: boolean[] = []
    const { stage, ui } = fakeStage({
      toCanvas: (config) => {
        hiddenWhileDrawing = ui.map((node) => node.shown)
        expect(config).toMatchObject({ x: 0, y: 0, pixelRatio: 8 })
        // Konva は「幅 × pixelRatio」を切り捨てる。切り捨てても 4000×2828 になる
        const { width, height } = config as { width: number; height: number }
        expect([Math.floor(width * 8), Math.floor(height * 8)]).toEqual([4000, 2828])
        return canvasWith(png)
      },
    })

    await expect(exportStage(stage, 0.25)).resolves.toBe(png)
    expect(hiddenWhileDrawing).toEqual([false, false])
    // 元から見えていなかった印は、見えないまま
    expect(ui.map((node) => node.shown)).toEqual([true, false])
  })

  test('絵を読み込み中の素材があるときは撮らない。撮れなかったときは、印を戻して失敗を伝える', async () => {
    const toCanvas = vi.fn()
    await expect(exportStage(fakeStage({ loading: 1, toCanvas }).stage, 0.5)).rejects.toMatchObject({
      code: 'EDITOR_EXPORT_NOT_READY',
    })
    expect(toCanvas).not.toHaveBeenCalled()

    const broken = fakeStage({
      toCanvas: () => {
        throw new DOMException('tainted', 'SecurityError')
      },
    })
    await expect(exportStage(broken.stage, 0.5)).rejects.toBeInstanceOf(ExportError)
    expect(broken.ui.map((node) => node.shown)).toEqual([true, false])

    // 別の住所の絵が許可なしに混ざると、PNG にする所でブラウザが断る
    const tainted = {
      toBlob: () => {
        throw new DOMException('tainted', 'SecurityError')
      },
    } as unknown as HTMLCanvasElement
    await expect(exportStage(fakeStage({ toCanvas: () => tainted }).stage, 0.5)).rejects.toMatchObject({
      code: 'EDITOR_EXPORT_FAILED',
    })
    await expect(exportStage(fakeStage({ toCanvas: () => canvasWith(null) }).stage, 0.5)).rejects.toMatchObject({
      code: 'EDITOR_EXPORT_FAILED',
    })
  })
})
