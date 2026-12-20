import '@testing-library/jest-dom/vitest'
import { render } from '@testing-library/react'
import type { EditorSpread } from '../editor/canvasConvert'
import SpreadThumbnail from './SpreadThumbnail'

// 右のページ（pages[0]）に、素材の入ったコマ枠と吹き出し。左のページに、紙の上の素材
const spread: EditorSpread = {
  id: 1,
  pages: [
    {
      id: 11,
      items: [
        {
          key: 'frame',
          type: 'FRAME',
          x: 100,
          y: 200,
          width: 400,
          height: 300,
          zIndex: 1,
          children: [{ key: 'inner', type: 'IMAGE', materialId: 10, x: -50, y: 20, width: 600, height: 200, zIndex: 1 }],
        },
        { key: 'balloon', type: 'BALLOON', text: 'こんにちは', x: 600, y: 100, width: 200, height: 120, zIndex: 2 },
      ],
    },
    { id: 12, items: [{ key: 'paper', type: 'IMAGE', materialId: 20, x: 10, y: 30, width: 100, height: 80, zIndex: 1 }] },
  ],
}

function renderThumbnail(materialUrls: Record<number, string> = { 10: '/uploads/materials/1/a.png', 20: '/uploads/materials/1/b.png' }) {
  return render(<SpreadThumbnail spread={spread} materialUrls={materialUrls} />).container
}

describe('SpreadThumbnail', () => {
  test('コマ枠・素材・吹き出しを、見開きの上の位置に描く（1ページ目は右）', () => {
    const container = renderThumbnail()

    const frame = container.querySelector('[data-kind="frame"] rect[fill="none"]')
    expect(frame).toHaveAttribute('x', '1100')
    expect(frame).toHaveAttribute('y', '200')

    const images = container.querySelectorAll('image')
    expect(images).toHaveLength(2)
    // 枠の中の素材は、枠からの位置で持っているので、枠の位置を足す
    expect(images[0]).toHaveAttribute('x', '1050')
    expect(images[0]).toHaveAttribute('y', '220')
    expect(images[1]).toHaveAttribute('x', '10')

    const balloon = container.querySelector('[data-kind="balloon"]')
    expect(balloon).toHaveAttribute('cx', '1700')
    expect(balloon).toHaveAttribute('cy', '160')
  })

  test('枠の中の物は、枠の形で切り取る', () => {
    const container = renderThumbnail()

    const clipped = container.querySelector('[data-kind="frame"] g[clip-path]')
    const clipId = clipped?.getAttribute('clip-path')?.match(/url\(#(.+)\)/)?.[1]
    expect(clipId).toMatch(/^[a-zA-Z0-9-]+$/)
    expect(clipped?.querySelector('image')).toBeInTheDocument()

    const clipRect = container.querySelector(`clipPath[id="${clipId}"] rect`)
    expect(clipRect).toHaveAttribute('x', '1100')
    expect(clipRect).toHaveAttribute('width', '400')
  })

  test('吹き出しの文字は描かない', () => {
    const container = renderThumbnail()

    expect(container).not.toHaveTextContent('こんにちは')
  })

  test('素材の住所がまだ分からないときは、置き場所を灰色で示す', () => {
    const container = renderThumbnail({})

    expect(container.querySelectorAll('image')).toHaveLength(0)
    expect(container.querySelectorAll('rect[fill="#E3E5E8"]')).toHaveLength(2)
  })
})
