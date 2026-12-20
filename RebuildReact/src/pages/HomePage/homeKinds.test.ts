import { describe, expect, test } from 'vitest'
import { HOME_ITEM_KINDS } from './homeItem'
import { HOME_KINDS_STORAGE_KEY, loadHomeKinds, toggleAllKinds, toggleKind } from './homeKinds'

const storageWith = (value: string | null) => ({ getItem: () => value })

describe('homeKinds', () => {
  test('覚えた値が無い・壊れているときは、全部選んだ状態', () => {
    expect(loadHomeKinds(storageWith(null))).toEqual([...HOME_ITEM_KINDS])
    expect(loadHomeKinds(storageWith('{壊れた'))).toEqual([...HOME_ITEM_KINDS])
    expect(loadHomeKinds(storageWith('"manga"'))).toEqual([...HOME_ITEM_KINDS])
  })

  test('覚えた値から、知らない種類を除き、ボタンの順に並べる', () => {
    expect(loadHomeKinds(storageWith('["memo","comic","manga"]'))).toEqual(['manga', 'memo'])
    expect(loadHomeKinds(storageWith('[]'))).toEqual([])
    expect(HOME_KINDS_STORAGE_KEY).toBe('homeKinds')
  })

  test('1つずつ入れる・外す', () => {
    expect(toggleKind(['manga', 'memo'], 'manga')).toEqual(['memo'])
    expect(toggleKind(['memo'], 'manga')).toEqual(['manga', 'memo'])
  })

  test('「すべて」は、全部選ばれていれば全部外し、そうでなければ全部選ぶ', () => {
    expect(toggleAllKinds([...HOME_ITEM_KINDS])).toEqual([])
    expect(toggleAllKinds(['memo'])).toEqual([...HOME_ITEM_KINDS])
    expect(toggleAllKinds([])).toEqual([...HOME_ITEM_KINDS])
  })
})
