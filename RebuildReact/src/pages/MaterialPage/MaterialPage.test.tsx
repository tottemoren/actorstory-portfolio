import '@testing-library/jest-dom/vitest'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import MaterialPage from './MaterialPage'
import * as folderApi from '../../api/folders'
import { ApiError } from '../../api/http'
import type { Material } from '../../types/Material'
import { MATERIAL_DRAG_TYPE } from '../CreateMangaPage/layout/useMaterialDrop'

vi.mock('../../utils/redirect', () => ({ goToLogin: vi.fn() }))
vi.mock('../../api/folders')

const people: Material[] = [
  { id: 10, folderId: 1, fileName: '正面.png', url: '/uploads/materials/1/front.png' },
  { id: 11, folderId: 1, fileName: '横顔.png', url: '/uploads/materials/1/side.png' },
]
const backgrounds: Material[] = [{ id: 20, folderId: 2, fileName: '教室の正面.png', url: '/uploads/materials/2/room.png' }]

function renderPage() {
  render(
    <MemoryRouter>
      <MaterialPage />
    </MemoryRouter>
  )
}

// 右の列の素材を、フォルダのカードへ落とす（ブラウザのドラッグ＆ドロップの代わりに、落とした時の出来事だけを起こす）
function dropMaterialOn(materialId: number, folderId: number) {
  const data = JSON.stringify({ materialId, naturalWidth: 0, naturalHeight: 0 })
  const dataTransfer = { types: [MATERIAL_DRAG_TYPE], getData: () => data, dropEffect: '' }
  const card = screen.getByTestId(`folder-card-${folderId}`)
  fireEvent.dragOver(card, { dataTransfer })
  fireEvent.drop(card, { dataTransfer })
}

function folderButton(name: string) {
  return screen.getByRole('button', { name: new RegExp(`^${name}`) })
}

describe('MaterialPage', () => {
  beforeEach(() => {
    // ヘッダーなど、画面の外側の部品が呼ぶ API
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({ items: [] }))))
    vi.mocked(folderApi.listFolders).mockResolvedValue([
      { id: 1, name: '人物' },
      { id: 2, name: '背景' },
    ])
    vi.mocked(folderApi.listMaterials).mockImplementation(async (folderId) => (folderId === 1 ? people : backgrounds))
    vi.mocked(folderApi.getMaterialUsage).mockResolvedValue({ mangaCount: 0 })
    vi.mocked(folderApi.deleteMaterial).mockResolvedValue()
    vi.mocked(folderApi.deleteFolder).mockResolvedValue()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.resetAllMocks()
  })

  test('左にフォルダ、右に最初のフォルダの素材を並べる', async () => {
    renderPage()

    expect(await screen.findByAltText('正面.png')).toBeInTheDocument()
    expect(folderButton('人物')).toHaveAttribute('aria-pressed', 'true')
    expect(within(folderButton('人物')).getByText('2 点')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: '人物' })).toBeInTheDocument()
    expect(screen.queryByAltText('教室の正面.png')).not.toBeInTheDocument()
  })

  test('フォルダを押すと、そのフォルダの素材に切り替わる', async () => {
    renderPage()
    await screen.findByAltText('正面.png')

    await userEvent.click(folderButton('背景'))

    expect(screen.getByAltText('教室の正面.png')).toBeInTheDocument()
    expect(screen.queryByAltText('正面.png')).not.toBeInTheDocument()
  })

  test('名前で探すと、すべてのフォルダから探し、どのフォルダの物かも出す', async () => {
    renderPage()
    await screen.findByAltText('正面.png')

    await userEvent.type(screen.getByRole('searchbox', { name: '素材の名前で探す' }), '正面')

    expect(screen.getByRole('heading', { name: '「正面」の検索結果' })).toBeInTheDocument()
    expect(screen.getByAltText('正面.png')).toBeInTheDocument()
    expect(screen.getByAltText('教室の正面.png')).toBeInTheDocument()
    expect(screen.queryByAltText('横顔.png')).not.toBeInTheDocument()
    const card = screen.getByAltText('教室の正面.png').closest('li') as HTMLElement
    expect(within(card).getByText('背景')).toBeInTheDocument()
  })

  test('当てはまる素材が無いときは、そう知らせる', async () => {
    renderPage()
    await screen.findByAltText('正面.png')

    await userEvent.type(screen.getByRole('searchbox', { name: '素材の名前で探す' }), '見つからない')

    expect(screen.getByText('当てはまる素材がありません。')).toBeInTheDocument()
  })

  test('「新しいフォルダを作る」の枠から名前を入れて作ると、そのフォルダを選ぶ', async () => {
    vi.mocked(folderApi.createFolder).mockResolvedValue({ id: 3, name: '小物' })
    renderPage()
    await screen.findByAltText('正面.png')

    await userEvent.click(screen.getByRole('button', { name: /新しいフォルダを作る/ }))
    await userEvent.type(screen.getByRole('textbox', { name: '新しいフォルダの名前' }), '  小物  ')
    await userEvent.click(screen.getByRole('button', { name: '作る' }))

    expect(folderApi.createFolder).toHaveBeenCalledWith('小物')
    expect(await screen.findByText('このフォルダには素材がありません。「＋ 追加」から上げましょう。')).toBeInTheDocument()
    expect(folderButton('小物')).toHaveAttribute('aria-pressed', 'true')
  })

  test('フォルダを作れなかったときは、窓の中に知らせ、窓は閉じない', async () => {
    vi.mocked(folderApi.createFolder).mockRejectedValue(new Error('network'))
    renderPage()
    await screen.findByAltText('正面.png')

    await userEvent.click(screen.getByRole('button', { name: /新しいフォルダを作る/ }))
    await userEvent.type(screen.getByRole('textbox', { name: '新しいフォルダの名前' }), '小物')
    await userEvent.click(screen.getByRole('button', { name: '作る' }))

    expect(await screen.findByText('フォルダを作れませんでした。')).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: '新しいフォルダの名前' })).toHaveValue('小物')
  })

  test('右の列の素材をフォルダのカードへドラッグすると、そのフォルダへ移す', async () => {
    vi.mocked(folderApi.moveMaterial).mockResolvedValue({ ...people[1], folderId: 2 })
    renderPage()
    await screen.findByAltText('正面.png')

    dropMaterialOn(11, 2)

    await waitFor(() => expect(folderApi.moveMaterial).toHaveBeenCalledWith(11, 2))
    await waitFor(() => expect(screen.queryByAltText('横顔.png')).not.toBeInTheDocument())
    expect(within(folderButton('人物')).getByText('1 点')).toBeInTheDocument()
    expect(within(folderButton('背景')).getByText('2 点')).toBeInTheDocument()
    await userEvent.click(folderButton('背景'))
    expect(screen.getByAltText('横顔.png')).toBeInTheDocument()
  })

  test('アイコンにしていた素材を移すと、元のフォルダのアイコンは最初の素材に戻る', async () => {
    vi.mocked(folderApi.listFolders).mockResolvedValue([
      { id: 1, name: '人物', iconMaterialId: 11 },
      { id: 2, name: '背景' },
    ])
    vi.mocked(folderApi.moveMaterial).mockResolvedValue({ ...people[1], folderId: 2 })
    renderPage()
    await screen.findByAltText('正面.png')
    const cover = () => within(folderButton('人物')).getByRole('presentation').getAttribute('src')
    expect(cover()).toContain('side.png')

    dropMaterialOn(11, 2)

    await waitFor(() => expect(cover()).toContain('front.png'))
  })

  test('移している途中に、同じ素材を別のフォルダへ落としても、2つ目は受け付けない', async () => {
    let finish: (material: Material) => void = () => {}
    vi.mocked(folderApi.moveMaterial).mockReturnValue(new Promise((resolve) => (finish = resolve)))
    vi.mocked(folderApi.listFolders).mockResolvedValue([
      { id: 1, name: '人物' },
      { id: 2, name: '背景' },
      { id: 3, name: '小物' },
    ])
    vi.mocked(folderApi.listMaterials).mockImplementation(async (folderId) => (folderId === 1 ? people : folderId === 2 ? backgrounds : []))
    renderPage()
    await screen.findByAltText('正面.png')

    dropMaterialOn(11, 2)
    dropMaterialOn(11, 3)
    finish({ ...people[1], folderId: 2 })

    await waitFor(() => expect(within(folderButton('背景')).getByText('2 点')).toBeInTheDocument())
    expect(folderApi.moveMaterial).toHaveBeenCalledTimes(1)
    expect(within(folderButton('小物')).getByText('0 点')).toBeInTheDocument()
  })

  test('同じフォルダのカードへ落としても、移さない', async () => {
    renderPage()
    await screen.findByAltText('正面.png')

    dropMaterialOn(10, 1)

    expect(folderApi.moveMaterial).not.toHaveBeenCalled()
  })

  test('移せなかったときは、知らせて、素材は元のフォルダに残す', async () => {
    vi.mocked(folderApi.moveMaterial).mockRejectedValue(new Error('network'))
    renderPage()
    await screen.findByAltText('正面.png')

    dropMaterialOn(11, 2)

    expect(await screen.findByText('素材を移せませんでした。')).toBeInTheDocument()
    expect(screen.getByAltText('横顔.png')).toBeInTheDocument()
  })

  test('探している間に画像を上げると、探す欄を空に戻し、上げた絵をフォルダの一覧で見せる', async () => {
    const uploaded: Material = { id: 12, folderId: 1, fileName: '猫.png', url: '/uploads/materials/1/cat.png' }
    vi.mocked(folderApi.uploadMaterial).mockResolvedValue(uploaded)
    renderPage()
    await screen.findByAltText('正面.png')
    const search = screen.getByRole('searchbox', { name: '素材の名前で探す' })
    await userEvent.type(search, '正面')

    await userEvent.upload(screen.getByTestId('material-file-input'), new File(['x'], '猫.png', { type: 'image/png' }))

    expect(search).toHaveValue('')
    expect(await screen.findByAltText('猫.png')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: '人物' })).toBeInTheDocument()
  })

  test('画像をまとめて選ぶと、選んでいるフォルダに1枚ずつ上げて並べる', async () => {
    const uploaded: Material = { id: 12, folderId: 1, fileName: '後ろ姿.png', url: '/uploads/materials/1/back.png' }
    vi.mocked(folderApi.uploadMaterial).mockResolvedValue(uploaded)
    renderPage()
    await screen.findByAltText('正面.png')
    const files = [new File(['x'], '後ろ姿.png', { type: 'image/png' }), new File(['y'], 'b.png', { type: 'image/png' })]

    await userEvent.upload(screen.getByTestId('material-file-input'), files)

    await waitFor(() => expect(folderApi.uploadMaterial).toHaveBeenCalledTimes(2))
    expect(folderApi.uploadMaterial).toHaveBeenCalledWith(1, files[0])
    expect((await screen.findAllByAltText('後ろ姿.png')).length).toBeGreaterThan(0)
  })

  test('上げられない画像は、送らずに理由を知らせる', async () => {
    renderPage()
    await screen.findByAltText('正面.png')

    await userEvent.upload(
      screen.getByTestId('material-file-input'),
      new File(['x'], 'a.gif', { type: 'image/gif' }),
      { applyAccept: false }
    )

    expect(await screen.findByText('上げられる画像は PNG・JPEG・WebP だけです。')).toBeInTheDocument()
    expect(folderApi.uploadMaterial).not.toHaveBeenCalled()
  })

  test('素材の「…」から削除すると、使っている漫画の数を確認に出してから消す', async () => {
    vi.mocked(folderApi.getMaterialUsage).mockResolvedValue({ mangaCount: 3 })
    renderPage()
    await screen.findByAltText('正面.png')

    await userEvent.click(screen.getByRole('button', { name: '『正面.png』のその他の操作' }))
    await userEvent.click(screen.getByRole('menuitem', { name: '削除' }))

    const dialog = screen.getByRole('dialog', { name: '素材を削除しますか？' })
    expect(await within(dialog).findByText(/この素材は 3 個の漫画で使われています/)).toBeInTheDocument()

    await userEvent.click(within(dialog).getByRole('button', { name: '削除' }))

    expect(folderApi.deleteMaterial).toHaveBeenCalledWith(10)
    await waitFor(() => expect(screen.queryByAltText('正面.png')).not.toBeInTheDocument())
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  test('使っている漫画の数を数えられなくても、漫画からも消えることを伝えて消せる', async () => {
    vi.mocked(folderApi.getMaterialUsage).mockRejectedValue(new ApiError('NETWORK_ERROR', 0))
    renderPage()
    await screen.findByAltText('正面.png')

    await userEvent.click(screen.getByRole('button', { name: '『正面.png』のその他の操作' }))
    await userEvent.click(screen.getByRole('menuitem', { name: '削除' }))

    const dialog = screen.getByRole('dialog')
    expect(await within(dialog).findByText('この素材を置いた漫画があれば、その漫画からも消えます。')).toBeInTheDocument()
    expect(within(dialog).getByRole('button', { name: '削除' })).toBeEnabled()
  })

  test('削除に失敗したら、確認の窓に知らせを出し、素材は残す', async () => {
    vi.mocked(folderApi.deleteMaterial).mockRejectedValue(new ApiError('REQUEST_FAILED', 500))
    renderPage()
    await screen.findByAltText('正面.png')

    await userEvent.click(screen.getByRole('button', { name: '『正面.png』のその他の操作' }))
    await userEvent.click(screen.getByRole('menuitem', { name: '削除' }))
    const dialog = screen.getByRole('dialog')
    await within(dialog).findByText('この素材は、どの漫画にも置かれていません。')
    await userEvent.click(within(dialog).getByRole('button', { name: '削除' }))

    expect(await within(dialog).findByText('素材を削除できませんでした。')).toBeInTheDocument()
    expect(screen.getByAltText('正面.png')).toBeInTheDocument()
  })

  test('フォルダの「…」から、アイコンにする絵を選ぶと、フォルダのアイコンが変わる', async () => {
    vi.mocked(folderApi.setFolderIcon).mockResolvedValue({ id: 1, name: '人物', iconMaterialId: 11 })
    renderPage()
    await screen.findByAltText('正面.png')
    const cover = () => folderButton('人物').querySelector('img')?.getAttribute('src')
    expect(cover()).toContain('/uploads/materials/1/front.png')

    await userEvent.click(screen.getByRole('button', { name: 'フォルダ『人物』のその他の操作' }))
    await userEvent.click(screen.getByRole('menuitem', { name: 'アイコンにする絵を選ぶ' }))
    const dialog = screen.getByRole('dialog', { name: '『人物』のアイコンにする絵' })
    expect(within(dialog).getByRole('button', { name: '正面.png' })).toHaveAttribute('aria-pressed', 'true')
    await userEvent.click(within(dialog).getByRole('button', { name: '横顔.png' }))

    expect(folderApi.setFolderIcon).toHaveBeenCalledWith(1, 11)
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(cover()).toContain('/uploads/materials/1/side.png')
  })

  test('素材が無いフォルダでは、アイコンにする絵を選べない', async () => {
    vi.mocked(folderApi.listFolders).mockResolvedValue([{ id: 3, name: '空' }])
    vi.mocked(folderApi.listMaterials).mockResolvedValue([])
    renderPage()
    await screen.findByText('このフォルダには素材がありません。「＋ 追加」から上げましょう。')

    await userEvent.click(screen.getByRole('button', { name: 'フォルダ『空』のその他の操作' }))

    expect(screen.getByRole('menuitem', { name: 'アイコンにする絵を選ぶ' })).toBeDisabled()
  })

  test('フォルダの「…」から削除すると、中の素材の数と漫画の数を確認に出し、素材ごと消して次のフォルダを選ぶ', async () => {
    vi.mocked(folderApi.getFolderUsage).mockResolvedValue({ materialCount: 2, mangaCount: 1 })
    renderPage()
    await screen.findByAltText('正面.png')

    await userEvent.click(screen.getByRole('button', { name: 'フォルダ『人物』のその他の操作' }))
    await userEvent.click(screen.getByRole('menuitem', { name: '削除' }))

    const dialog = screen.getByRole('dialog', { name: 'フォルダを削除しますか？' })
    expect(await within(dialog).findByText(/中の素材 2 枚も消え、1 個の漫画から配置が外れます/)).toBeInTheDocument()
    await userEvent.click(within(dialog).getByRole('button', { name: '削除' }))

    expect(folderApi.deleteFolder).toHaveBeenCalledWith(1)
    await waitFor(() => expect(screen.queryByRole('button', { name: /^人物/ })).not.toBeInTheDocument())
    expect(folderButton('背景')).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByAltText('教室の正面.png')).toBeInTheDocument()
  })

  test('フォルダの中身を数え終えるまでは、削除を押せない', async () => {
    vi.mocked(folderApi.getFolderUsage).mockReturnValue(new Promise(() => {}))
    renderPage()
    await screen.findByAltText('正面.png')

    await userEvent.click(screen.getByRole('button', { name: 'フォルダ『人物』のその他の操作' }))
    await userEvent.click(screen.getByRole('menuitem', { name: '削除' }))

    const dialog = screen.getByRole('dialog')
    expect(within(dialog).getByText('中の素材と、それを使っている漫画を数えています…')).toBeInTheDocument()
    expect(within(dialog).getByRole('button', { name: '削除' })).toBeDisabled()
  })
})
