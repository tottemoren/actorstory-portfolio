import '@testing-library/jest-dom/vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import MaterialPalette from './MaterialPalette'
import { MATERIAL_DRAG_TYPE } from './useMaterialDrop'
import type { Folder } from '../../../types/Folder'
import type { Material } from '../../../types/Material'

const folder: Folder = { id: 1, name: '人物' }
const materials: Material[] = [
  { id: 10, folderId: 1, fileName: '正面.png', url: '/uploads/materials/1/front.png' },
  { id: 11, folderId: 1, fileName: '横顔.png', url: '/uploads/materials/1/side.png' },
]

function renderPalette(props: Partial<React.ComponentProps<typeof MaterialPalette>> = {}) {
  const merged = {
    folder,
    materials,
    isUploading: false,
    onUpload: vi.fn(),
    ...props,
  }
  render(<MaterialPalette {...merged} />)
  return merged
}

describe('MaterialPalette', () => {
  test('選択中フォルダの名前と素材が表示される', () => {
    renderPalette()

    expect(screen.getByRole('heading', { name: '人物' })).toBeInTheDocument()
    expect(screen.getByText('2 点')).toBeInTheDocument()
    expect(screen.getByAltText('正面.png')).toBeInTheDocument()
    expect(screen.getByAltText('横顔.png')).toBeInTheDocument()
  })

  test('素材が無いフォルダでは、「＋ 追加」から上げる案内を出す', () => {
    renderPalette({ materials: [] })

    expect(screen.getByText(/「＋ 追加」から上げましょう/)).toBeInTheDocument()
  })

  test('フォルダが選ばれていないときは、選び方の案内だけを出し、追加のボタンは出さない', () => {
    renderPalette({ folder: null, materials: [] })

    expect(screen.getByText(/上のフォルダを選ぶと/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: '＋ 追加' })).not.toBeInTheDocument()
  })

  test('画像をまとめて選ぶと、選んだファイルを渡す。上げている間はボタンを押せない', async () => {
    const { onUpload } = renderPalette()
    const files = [new File(['x'], 'a.png', { type: 'image/png' }), new File(['y'], 'b.png', { type: 'image/png' })]

    await userEvent.upload(screen.getByTestId('material-file-input'), files)

    expect(onUpload).toHaveBeenCalledWith(files)
  })

  test('上げている間は「アップロード中…」になり、押せない', () => {
    renderPalette({ isUploading: true })

    expect(screen.getByRole('button', { name: 'アップロード中…' })).toBeDisabled()
  })

  test('漫画作成画面の形（探す欄・「…」なし）では、素材を消すボタンも探す欄も出さない', () => {
    renderPalette()

    expect(screen.queryByRole('button', { name: /その他の操作/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('searchbox')).not.toBeInTheDocument()
  })

  test('探す欄と「…」を渡すと出す。探しているときは見出しと、どのフォルダの物かを出す', () => {
    const onSelect = vi.fn()
    renderPalette({
      search: { query: '正面', onQueryChange: vi.fn(), folderNames: { 1: '人物' } },
      materials: [materials[0]],
      menuOf: () => [{ label: '削除', onSelect }],
    })

    expect(screen.getByRole('searchbox', { name: '素材の名前で探す' })).toHaveValue('正面')
    expect(screen.getByRole('heading', { name: '「正面」の検索結果' })).toBeInTheDocument()
    expect(screen.getByText('人物')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '『正面.png』のその他の操作' })).toBeInTheDocument()
  })

  test('ドラッグを始めると、素材のIDと元の大きさを渡す（サーバー名は含めない）', () => {
    renderPalette()
    const setData = vi.fn()

    fireEvent.dragStart(screen.getByAltText('横顔.png'), { dataTransfer: { setData, effectAllowed: '' } })

    expect(setData).toHaveBeenCalledWith(MATERIAL_DRAG_TYPE, expect.any(String))
    expect(JSON.parse(setData.mock.calls[0][1])).toEqual({ materialId: 11, naturalWidth: 0, naturalHeight: 0 })
  })
})
