import type { MemoThemeRef } from "../types/Memo";
import { messageFor } from "./messages";

// 画面に出すテーマの名前。決まった7つは辞書（MEMO_THEME_WORLD など）から、自分で足したテーマは名前をそのまま出す
export function themeName(theme: Pick<MemoThemeRef, "code" | "name">): string {
  if (!theme.code) return theme.name;
  const key = `MEMO_THEME_${theme.code}`;
  const text = messageFor(key);
  return text === key ? theme.name : text;
}
