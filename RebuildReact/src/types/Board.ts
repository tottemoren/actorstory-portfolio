// 白紙ボードの API の形（docs/05-api/specifications/boards.md）

export type BoardItemType = "STORY" | "MEMO";

// LANDSCAPE（横長：ストーリーが右から左へ流れ、中は縦書き）か PORTRAIT（縦長：上から下へ流れ、中は横書き）
export type BoardOrientation = "LANDSCAPE" | "PORTRAIT";

// アイデア帳を置く側。A は縦長の左・横長の上、B は縦長の右・横長の下
export type BoardSide = "A" | "B";

export type BoardLine = {
  id: number;
  talkerName: string | null;
  line: string | null;
};

// 中央の流れに入れたストーリー
export type BoardStory = {
  id: number;
  title: string | null;
  summary: string | null;
  writingDirection: string | null;
  dialogues: BoardLine[];
};

// 置き場所：どちら側・どのストーリーの（null は流れの最後の枠）・何行目の横か（0＝題、1＝あらすじ、2 から＝セリフ）
export type BoardFrame = {
  side: BoardSide;
  storyId: number | null;
  lineNo: number;
};

// 両側の枠に置いたアイデア帳
export type BoardMemo = BoardFrame & {
  id: number;
  title: string | null;
  content: string | null;
  writingDirection: string | null;
};

export type BoardDetail = {
  id: number;
  title: string;
  concept: string | null;
  orientation: BoardOrientation;
  mangaCount: number;
  updatedAt: string;
  stories: BoardStory[];
  memos: BoardMemo[];
};

export type BoardSummary = {
  id: number;
  title: string;
  concept: string | null;
  stories: { id: number; title: string | null }[];
  mangaCount: number;
  updatedAt: string;
};

// どの物か（並べる窓・ヘッダーから跳ぶ先など）
export type BoardItemRef = { type: BoardItemType; id: number };

// 置き換えで送る形（流れのストーリーの順と、置いたアイデア帳と置き場所）
export type BoardItemsInput = {
  stories: number[];
  memos: (BoardFrame & { id: number })[];
};

export type BoardSettings = { title: string; concept: string | null; orientation: BoardOrientation };
