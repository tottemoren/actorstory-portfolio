export type CardSize = "small" | "medium" | "large"

// 改行は、1行ぶんの幅を使うので、文字数に足して数える
const CHARS_PER_LINE_BREAK = 20
const MEDIUM_FROM = 60
const LARGE_FROM = 200

// 中身の量で、カードの大きさを3段階に分ける（ホームの整理 ②。大きさを変えて、隙間なく並べるため）
export function cardSize(text: string | null | undefined): CardSize {
  const body = (text ?? "").trim()
  const lineBreaks = (body.match(/\n/g) ?? []).length
  const amount = body.length + lineBreaks * CHARS_PER_LINE_BREAK
  if (amount >= LARGE_FROM) return "large"
  if (amount >= MEDIUM_FROM) return "medium"
  return "small"
}
