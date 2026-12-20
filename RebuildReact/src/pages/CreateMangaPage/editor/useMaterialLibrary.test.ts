import { act, renderHook, waitFor } from '@testing-library/react'
import { useMaterialLibrary } from './useMaterialLibrary'
import * as folderApi from '../../../api/folders'

vi.mock('../../../api/folders')

describe('useMaterialLibrary', () => {
  afterEach(() => {
    vi.resetAllMocks()
  })

  test('このタブに戻ってきたら読み直し、別のタブで消された素材を一覧から外す', async () => {
    vi.mocked(folderApi.listFolders).mockResolvedValue([{ id: 1, name: '人物' }])
    vi.mocked(folderApi.listMaterials).mockResolvedValueOnce([
      { id: 10, folderId: 1, fileName: '正面.png', url: '/a.png' },
      { id: 11, folderId: 1, fileName: '横顔.png', url: '/b.png' },
    ])
    const { result } = renderHook(() => useMaterialLibrary())
    await waitFor(() => expect(result.current.materialsByFolder[1]).toHaveLength(2))

    vi.mocked(folderApi.listMaterials).mockResolvedValueOnce([{ id: 10, folderId: 1, fileName: '正面.png', url: '/a.png' }])
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'))
    })

    await waitFor(() => expect(result.current.materialsByFolder[1]).toHaveLength(1))
    expect(result.current.selectedFolderId).toBe(1)
  })
  test('画像を追加すると、選んでいるフォルダに上げて並べる。だめな種類は理由を知らせて残りは続ける', async () => {
    vi.mocked(folderApi.listFolders).mockResolvedValue([{ id: 1, name: '人物' }])
    vi.mocked(folderApi.listMaterials).mockResolvedValue([])
    vi.mocked(folderApi.uploadMaterial).mockResolvedValue({ id: 12, folderId: 1, fileName: 'a.png', url: '/a.png' })
    const { result } = renderHook(() => useMaterialLibrary())
    await waitFor(() => expect(result.current.selectedFolderId).toBe(1))

    await act(() =>
      result.current.upload([new File(['x'], 'a.gif', { type: 'image/gif' }), new File(['x'], 'a.png', { type: 'image/png' })])
    )

    expect(folderApi.uploadMaterial).toHaveBeenCalledTimes(1)
    expect(result.current.materialsByFolder[1]).toHaveLength(1)
    expect(result.current.errorCode).toBe('UNSUPPORTED_IMAGE_TYPE')
    expect(result.current.isUploading).toBe(false)
  })
})
