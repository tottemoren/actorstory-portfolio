import { downloadBlob, exportFileName } from './exportFile'

describe('exportFile', () => {
  test('ファイル名は「タイトル_ページ-ページ.png」。使えない文字は _ にし、空なら manga にする', () => {
    expect(exportFileName('はじまりの朝', 0)).toBe('はじまりの朝_1-2.png')
    expect(exportFileName('第1話: 雨/晴れ?', 2)).toBe('第1話_ 雨_晴れ__5-6.png')
    expect(exportFileName('   ', 1)).toBe('manga_3-4.png')
    expect(exportFileName('あ'.repeat(150), 0)).toBe(`${'あ'.repeat(100)}_1-2.png`)
  })

  test('保存させるときは、名前を付けたリンクを押し、住所は後で片付ける', () => {
    vi.useFakeTimers()
    const createObjectURL = vi.fn(() => 'blob:png')
    const revokeObjectURL = vi.fn()
    vi.stubGlobal('URL', { ...URL, createObjectURL, revokeObjectURL })
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      expect(this.download).toBe('a_1-2.png')
      expect(this.href).toBe('blob:png')
    })

    downloadBlob(new Blob(['x']), 'a_1-2.png')

    expect(click).toHaveBeenCalledTimes(1)
    expect(document.querySelector('a[download]')).toBeNull()
    expect(revokeObjectURL).not.toHaveBeenCalled()
    vi.runAllTimers()
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:png')

    click.mockRestore()
    vi.unstubAllGlobals()
    vi.useRealTimers()
  })
})
