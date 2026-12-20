// ホームに並べる物の種類と、URL（/home?open=memo-12）での書き方。
// 種類を足すときは、ここと、HomePage の読み込み・カード・詳しく見る部品に足す

// 切り替えのボタンを並べる順（ロードマップ「ホームの整理」⑤）
export const HOME_ITEM_KINDS = ["manga", "illustration", "board", "story", "memo"] as const
export type HomeItemKind = (typeof HOME_ITEM_KINDS)[number]

export type HomeItemRef = { kind: HomeItemKind; id: number }

// 画面の文字の辞書（utils/messages.ts）の項目名。ボタンの文字と、カード・詳しく見る画面の名札
export const KIND_BUTTON_KEYS: Record<HomeItemKind, string> = {
  manga: "HOME_KIND_BUTTON_MANGA",
  illustration: "HOME_KIND_BUTTON_ILLUSTRATION",
  board: "HOME_KIND_BUTTON_BOARD",
  story: "HOME_KIND_BUTTON_STORY",
  memo: "HOME_KIND_BUTTON_MEMO",
}

export const KIND_LABEL_KEYS: Record<HomeItemKind, string> = {
  manga: "HOME_KIND_MANGA",
  illustration: "HOME_KIND_ILLUSTRATION",
  board: "HOME_KIND_BOARD",
  story: "HOME_KIND_STORY",
  memo: "HOME_KIND_MEMO",
}

// 詳しく見ている物を表す URL の項目の名前
export const OPEN_PARAM = "open"

export function formatItemRef(ref: HomeItemRef): string {
  return `${ref.kind}-${ref.id}`
}

// 読めない値（種類が違う・番号でない）は null
export function parseItemRef(value: string | null): HomeItemRef | null {
  const match = value?.match(/^([a-z]+)-(\d+)$/)
  if (!match) return null
  const kind = HOME_ITEM_KINDS.find((k) => k === match[1])
  const id = Number(match[2])
  return kind && Number.isSafeInteger(id) && id > 0 ? { kind, id } : null
}

// 漫画作成画面（その漫画を開いた状態）
export function mangaEditPath(mangaId: number): string {
  return `/CreateMangaPage?mangaId=${mangaId}`
}

// 「編集」で移る先（その画面で、この物が開いた状態になる）。
// 白紙ボードは単独の画面が無い（段階5）ので、ボードを使う漫画から決める（HomePage の boardEditPath）
export function editPathOf(ref: HomeItemRef): string | null {
  switch (ref.kind) {
    case "memo":
      return `/MemoPage?memoId=${ref.id}`
    case "story":
      return `/StoryCreatePage?storyId=${ref.id}`
    case "manga":
      return mangaEditPath(ref.id)
    // 素材画面は、フォルダを指定して開けないので、画面を開くだけ
    case "illustration":
      return "/IllustrationPage"
    case "board":
      return null
  }
}
