import { describe, expect, test } from 'vitest'
import { relativeTime } from './relativeTime'

const now = new Date('2026-12-11T12:00:00Z')
const before = (ms: number) => new Date(now.getTime() - ms).toISOString()
const MINUTE = 60 * 1000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

describe('relativeTime', () => {
  test('1分より前でなければ「たった今」', () => {
    expect(relativeTime(before(0), now)).toBe('たった今')
    expect(relativeTime(before(59 * 1000), now)).toBe('たった今')
  })

  test('未来の時刻（端末の時計のずれ）も「たった今」', () => {
    expect(relativeTime(before(-5 * MINUTE), now)).toBe('たった今')
  })

  test('1時間より前でなければ「◯分前」（切り捨て）', () => {
    expect(relativeTime(before(MINUTE), now)).toBe('1分前')
    expect(relativeTime(before(59 * MINUTE + 59 * 1000), now)).toBe('59分前')
  })

  test('1日より前でなければ「◯時間前」', () => {
    expect(relativeTime(before(HOUR), now)).toBe('1時間前')
    expect(relativeTime(before(23 * HOUR + 59 * MINUTE), now)).toBe('23時間前')
  })

  test('7日より前でなければ「◯日前」', () => {
    expect(relativeTime(before(DAY), now)).toBe('1日前')
    expect(relativeTime(before(6 * DAY + 23 * HOUR), now)).toBe('6日前')
  })

  test('7日以上前は日付', () => {
    const iso = before(7 * DAY)
    const d = new Date(iso)
    const pad = (n: number) => String(n).padStart(2, '0')
    expect(relativeTime(iso, now)).toBe(`${d.getFullYear()}/${pad(d.getMonth() + 1)}/${pad(d.getDate())}`)
  })

  test('読めない日時は空にする', () => {
    expect(relativeTime('not-a-date', now)).toBe('')
  })
})
