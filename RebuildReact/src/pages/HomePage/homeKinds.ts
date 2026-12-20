// ホームで表示する種類の選び方（ホームの整理 ⑤）。選んだ状態はブラウザに覚え、最初は全部選んだ状態にする

import { HOME_ITEM_KINDS, type HomeItemKind } from "./homeItem"

export const HOME_KINDS_STORAGE_KEY = "homeKinds"

// 覚えた値が読めない（初めて・壊れている）ときは、全部選んだ状態
export function loadHomeKinds(storage: Pick<Storage, "getItem"> = localStorage): HomeItemKind[] {
  try {
    const saved: unknown = JSON.parse(storage.getItem(HOME_KINDS_STORAGE_KEY) ?? "null")
    if (!Array.isArray(saved)) return [...HOME_ITEM_KINDS]
    return HOME_ITEM_KINDS.filter((kind) => saved.includes(kind))
  } catch {
    return [...HOME_ITEM_KINDS]
  }
}

export function saveHomeKinds(kinds: HomeItemKind[], storage: Pick<Storage, "setItem"> = localStorage): void {
  try {
    storage.setItem(HOME_KINDS_STORAGE_KEY, JSON.stringify(kinds))
  } catch {
    // 覚えられない（プライベートブラウズなど）ときも、画面の上では切り替える
  }
}

// 1つの種類を入れる・外す（並びはボタンの順にそろえる）
export function toggleKind(kinds: HomeItemKind[], kind: HomeItemKind): HomeItemKind[] {
  const next = kinds.includes(kind) ? kinds.filter((k) => k !== kind) : [...kinds, kind]
  return HOME_ITEM_KINDS.filter((k) => next.includes(k))
}

export function hasAllKinds(kinds: HomeItemKind[]): boolean {
  return HOME_ITEM_KINDS.every((kind) => kinds.includes(kind))
}

// 「すべて」：全部選ばれていれば全部外し、そうでなければ全部選ぶ
export function toggleAllKinds(kinds: HomeItemKind[]): HomeItemKind[] {
  return hasAllKinds(kinds) ? [] : [...HOME_ITEM_KINDS]
}
