import { folderCoverUrl, folderCoverUrls } from './folderCover'

const materials = [
  { id: 1, folderId: 5, fileName: 'a.png', url: '/a.png' },
  { id: 2, folderId: 5, fileName: 'b.png', url: '/b.png' },
]

describe('folderCoverUrl', () => {
  test('選んだ絵があれば、それをアイコンにする', () => {
    expect(folderCoverUrl({ id: 5, name: '人物', iconMaterialId: 2 }, materials)).toBe('/b.png')
  })

  test('選んでいない・もう無い絵なら、最初の素材にする', () => {
    expect(folderCoverUrl({ id: 5, name: '人物', iconMaterialId: null }, materials)).toBe('/a.png')
    expect(folderCoverUrl({ id: 5, name: '人物', iconMaterialId: 99 }, materials)).toBe('/a.png')
  })

  test('素材が無ければ null。一覧には含めない', () => {
    expect(folderCoverUrl({ id: 6, name: '空' }, [])).toBeNull()
    expect(folderCoverUrls([{ id: 5, name: '人物' }, { id: 6, name: '空' }], { 5: materials, 6: [] })).toEqual({ 5: '/a.png' })
  })
})
