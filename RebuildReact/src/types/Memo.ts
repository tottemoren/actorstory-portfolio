export type WritingDirection = "horizontal" | "vertical";

// アイデア帳に付いているテーマ。code があるものは決まった7つ（画面の名前は辞書で決める）
export type MemoThemeRef = {
  id: number;
  code: string | null;
  name: string;
};

export type Memo = {
  id: number;
  title: string;
  content: string;
  writingDirection: WritingDirection;
  // 「なし」は null（古い返事には項目が無い）
  theme?: MemoThemeRef | null;
  createdAt?: string;
  updatedAt?: string;
};
