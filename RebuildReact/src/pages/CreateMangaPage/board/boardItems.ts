// 白紙ボードの並びを扱う関数（React に頼らない。テストする）。
// ボードは「中央＝ストーリーの流れ、両側＝アイデア帳を置く枠の列」。流れを行（題・あらすじ・セリフ1つ）に分け、
// 各行の左右（横長では上下）に枠を1つずつ出す。変えた並びは、まるごと API に送って置き換える（PUT /api/boards/{id}/items）

import type {
  BoardDetail,
  BoardFrame,
  BoardItemRef,
  BoardItemsInput,
  BoardLine,
  BoardMemo,
  BoardSide,
  BoardStory,
} from "../../../types/Board";

export const SIDES: BoardSide[] = ["A", "B"];

// 行の番号：0＝題、1＝あらすじ、2 から＝セリフ
export const TITLE_LINE = 0;
export const SUMMARY_LINE = 1;
const FIRST_DIALOGUE_LINE = 2;

// 流れの最後に出す枠の行の数（置いた物の次にも、1行は空いた行を出す）
const MIN_TAIL_ROWS = 3;

export type BoardRow = {
  key: string;
  kind: "title" | "summary" | "line" | "tail";
  storyId: number | null;
  lineNo: number;
  story?: BoardStory;
  line?: BoardLine;
  // その行の左右（上下）に置いたアイデア帳。ふつうは0か1個。セリフが減って寄せたときだけ、2個以上になる
  memos: Record<BoardSide, BoardMemo[]>;
};

function lastLineOf(story: BoardStory): number {
  return SUMMARY_LINE + story.dialogues.length;
}

// アイデア帳を出す行。ストーリー画面でセリフが減り、行が無くなったときは、そのストーリーの最後の行に寄せる
function shownLineOf(memo: BoardMemo, stories: Map<number, BoardStory>): number {
  if (memo.storyId === null) return memo.lineNo;
  const story = stories.get(memo.storyId);
  return story ? Math.min(memo.lineNo, lastLineOf(story)) : memo.lineNo;
}

export function rowsOf(board: BoardDetail): BoardRow[] {
  const stories = new Map(board.stories.map((story) => [story.id, story]));
  const memosAt = (storyId: number | null, lineNo: number): Record<BoardSide, BoardMemo[]> => {
    const here = board.memos.filter((memo) => memo.storyId === storyId && shownLineOf(memo, stories) === lineNo);
    return { A: here.filter((memo) => memo.side === "A"), B: here.filter((memo) => memo.side === "B") };
  };

  const rows: BoardRow[] = [];
  for (const story of board.stories) {
    rows.push({ key: `s${story.id}-title`, kind: "title", storyId: story.id, lineNo: TITLE_LINE, story, memos: memosAt(story.id, TITLE_LINE) });
    rows.push({ key: `s${story.id}-summary`, kind: "summary", storyId: story.id, lineNo: SUMMARY_LINE, story, memos: memosAt(story.id, SUMMARY_LINE) });
    story.dialogues.forEach((line, index) => {
      const lineNo = FIRST_DIALOGUE_LINE + index;
      rows.push({ key: `s${story.id}-l${lineNo}`, kind: "line", storyId: story.id, lineNo, story, line, memos: memosAt(story.id, lineNo) });
    });
  }
  const lastTail = Math.max(-1, ...board.memos.filter((memo) => memo.storyId === null).map((memo) => memo.lineNo));
  const tailRows = Math.max(MIN_TAIL_ROWS, lastTail + 2);
  for (let lineNo = 0; lineNo < tailRows; lineNo++) {
    rows.push({ key: `tail-${lineNo}`, kind: "tail", storyId: null, lineNo, memos: memosAt(null, lineNo) });
  }
  return rows;
}

export function inputOf(board: BoardDetail): BoardItemsInput {
  return {
    stories: board.stories.map((story) => story.id),
    memos: board.memos.map(({ id, side, storyId, lineNo }) => ({ id, side, storyId, lineNo })),
  };
}

// 流れの最後につなげる。すでに入っていれば、そのまま
export function withStoryAdded(board: BoardDetail, storyId: number): BoardItemsInput {
  const input = inputOf(board);
  return input.stories.includes(storyId) ? input : { ...input, stories: [...input.stories, storyId] };
}

// ストーリーを外すと、その横に置いたアイデア帳も外れる
export function withStoryRemoved(board: BoardDetail, storyId: number): BoardItemsInput {
  const input = inputOf(board);
  return {
    stories: input.stories.filter((id) => id !== storyId),
    memos: input.memos.filter((memo) => memo.storyId !== storyId),
  };
}

// step が -1 なら流れの前（上・右）へ、1 なら後ろ（下・左）へ。横のアイデア帳は、ストーリーと一緒に動く
export function withStoryMoved(board: BoardDetail, storyId: number, step: -1 | 1): BoardItemsInput {
  const input = inputOf(board);
  const from = input.stories.indexOf(storyId);
  const to = from + step;
  if (from < 0 || to < 0 || to >= input.stories.length) return input;
  const stories = [...input.stories];
  [stories[from], stories[to]] = [stories[to], stories[from]];
  return { ...input, stories };
}

// 空いた枠にアイデア帳を置く。すでにボードのどこかに置いていれば、そのまま（動かすときは外して置き直す）
export function withMemoPlaced(board: BoardDetail, memoId: number, frame: BoardFrame): BoardItemsInput {
  const input = inputOf(board);
  return input.memos.some((memo) => memo.id === memoId)
    ? input
    : { ...input, memos: [...input.memos, { id: memoId, ...frame }] };
}

export function withMemoRemoved(board: BoardDetail, memoId: number): BoardItemsInput {
  const input = inputOf(board);
  return { ...input, memos: input.memos.filter((memo) => memo.id !== memoId) };
}

// 漫画が使うボードでは、最後のストーリーは外せない（設計ルール M14。サーバーも 409 で止める）
export function canRemoveStory(board: BoardDetail): boolean {
  return board.mangaCount === 0 || board.stories.length > 1;
}

// ストーリーの横に置いたアイデア帳の数（外すときの確認に使う）
export function memosBeside(board: BoardDetail, storyId: number): number {
  return board.memos.filter((memo) => memo.storyId === storyId).length;
}

// 要素の ID（ヘッダーのストーリー欄から、そのストーリーの題へスクロールするため）
export function boardCardId(item: BoardItemRef): string {
  return `board-item-${item.type}-${item.id}`;
}

// 元の作品の編集画面の住所
export function editPathOf(item: BoardItemRef): string {
  return item.type === "STORY" ? `/StoryCreatePage?storyId=${item.id}` : `/MemoPage?memoId=${item.id}`;
}
