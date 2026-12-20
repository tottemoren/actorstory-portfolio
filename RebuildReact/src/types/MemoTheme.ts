import type { MemoThemeRef } from "./Memo";

// 選べるテーマの一覧の1行（docs/05-api/specifications/memo-themes.md）。memoCount は、付けているアイデア帳の数
export type MemoTheme = MemoThemeRef & {
  memoCount: number;
};
