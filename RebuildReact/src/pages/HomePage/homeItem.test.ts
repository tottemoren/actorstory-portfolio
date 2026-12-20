import { describe, expect, test } from 'vitest'
import { editPathOf, formatItemRef, parseItemRef } from './homeItem'

describe('homeItem', () => {
  test('URL の値と行き来できる', () => {
    expect(formatItemRef({ kind: 'memo', id: 12 })).toBe('memo-12')
    expect(parseItemRef('memo-12')).toEqual({ kind: 'memo', id: 12 })
    expect(parseItemRef('story-3')).toEqual({ kind: 'story', id: 3 })
    expect(parseItemRef('manga-1')).toEqual({ kind: 'manga', id: 1 })
    expect(parseItemRef('illustration-4')).toEqual({ kind: 'illustration', id: 4 })
    expect(parseItemRef('board-5')).toEqual({ kind: 'board', id: 5 })
  })

  test('読めない値は null', () => {
    expect(parseItemRef(null)).toBeNull()
    expect(parseItemRef('comic-1')).toBeNull()
    expect(parseItemRef('memo-0')).toBeNull()
    expect(parseItemRef('memo-1x')).toBeNull()
    expect(parseItemRef('memo')).toBeNull()
  })

  test('編集の行き先（白紙ボードは、ボードを使う漫画から決めるので、ここでは null）', () => {
    expect(editPathOf({ kind: 'memo', id: 2 })).toBe('/MemoPage?memoId=2')
    expect(editPathOf({ kind: 'story', id: 7 })).toBe('/StoryCreatePage?storyId=7')
    expect(editPathOf({ kind: 'manga', id: 3 })).toBe('/CreateMangaPage?mangaId=3')
    expect(editPathOf({ kind: 'illustration', id: 4 })).toBe('/IllustrationPage')
    expect(editPathOf({ kind: 'board', id: 5 })).toBeNull()
  })
})
