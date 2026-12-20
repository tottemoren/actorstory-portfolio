import { describe, expect, it } from "vitest";

import type { BoardDetail, BoardMemo, BoardStory } from "../../../types/Board";
import {
  canRemoveStory,
  inputOf,
  memosBeside,
  rowsOf,
  withMemoPlaced,
  withMemoRemoved,
  withStoryAdded,
  withStoryMoved,
  withStoryRemoved,
} from "./boardItems";

const story = (id: number, lines: number): BoardStory => ({
  id,
  title: `話${id}`,
  summary: null,
  writingDirection: "VERTICAL",
  dialogues: Array.from({ length: lines }, (_, index) => ({ id: id * 100 + index, talkerName: "A", line: `${index}` })),
});

const memo = (id: number, side: "A" | "B", storyId: number | null, lineNo: number): BoardMemo => ({
  id,
  title: `メモ${id}`,
  content: null,
  writingDirection: "vertical",
  side,
  storyId,
  lineNo,
});

const boardOf = (stories: BoardStory[], memos: BoardMemo[] = [], mangaCount = 1): BoardDetail => ({
  id: 1,
  title: "ボード",
  concept: null,
  orientation: "PORTRAIT",
  mangaCount,
  updatedAt: "",
  stories,
  memos,
});

describe("rowsOf", () => {
  it("ストーリーごとに題・あらすじ・セリフの行を作り、最後に3行の枠を足す", () => {
    const rows = rowsOf(boardOf([story(1, 2), story(2, 0)]));
    expect(rows.map((row) => `${row.kind}:${row.storyId}:${row.lineNo}`)).toEqual([
      "title:1:0",
      "summary:1:1",
      "line:1:2",
      "line:1:3",
      "title:2:0",
      "summary:2:1",
      "tail:null:0",
      "tail:null:1",
      "tail:null:2",
    ]);
  });

  it("アイデア帳は置いた行の側に出る。セリフが減って行が無ければ、そのストーリーの最後の行に寄せる", () => {
    const rows = rowsOf(boardOf([story(1, 1)], [memo(8, "A", 1, 2), memo(9, "A", 1, 5), memo(7, "B", 1, 0)]));
    const last = rows.find((row) => row.storyId === 1 && row.lineNo === 2)!;
    expect(last.memos.A.map((m) => m.id)).toEqual([8, 9]);
    expect(rows[0].memos.B.map((m) => m.id)).toEqual([7]);
  });

  it("流れの最後の枠に置くと、その次にも空いた行が出る", () => {
    const rows = rowsOf(boardOf([story(1, 0)], [memo(8, "B", null, 3)]));
    expect(rows.filter((row) => row.kind === "tail")).toHaveLength(5);
  });
});

describe("並びを変える", () => {
  const board = boardOf([story(1, 1), story(2, 1)], [memo(8, "A", 1, 2), memo(9, "B", null, 0)]);

  it("ストーリーを最後につなげる。入っていれば何もしない", () => {
    expect(withStoryAdded(board, 3).stories).toEqual([1, 2, 3]);
    expect(withStoryAdded(board, 1)).toEqual(inputOf(board));
  });

  it("ストーリーを外すと、横のアイデア帳も外れる", () => {
    expect(withStoryRemoved(board, 1)).toEqual({ stories: [2], memos: [{ id: 9, side: "B", storyId: null, lineNo: 0 }] });
    expect(memosBeside(board, 1)).toBe(1);
  });

  it("ストーリーを前後に動かす。端では動かない。アイデア帳の置き場所はそのまま", () => {
    expect(withStoryMoved(board, 2, -1)).toEqual({ ...inputOf(board), stories: [2, 1] });
    expect(withStoryMoved(board, 1, -1).stories).toEqual([1, 2]);
  });

  it("アイデア帳を空いた枠に置き、外す。置いてある物は置き直さない", () => {
    expect(withMemoPlaced(board, 10, { side: "B", storyId: 2, lineNo: 2 }).memos).toContainEqual({ id: 10, side: "B", storyId: 2, lineNo: 2 });
    expect(withMemoPlaced(board, 8, { side: "B", storyId: 2, lineNo: 2 })).toEqual(inputOf(board));
    expect(withMemoRemoved(board, 8).memos.map((m) => m.id)).toEqual([9]);
  });

  it("漫画が使うボードの最後のストーリーは外せない", () => {
    expect(canRemoveStory(boardOf([story(1, 0)]))).toBe(false);
    expect(canRemoveStory(boardOf([story(1, 0)], [], 0))).toBe(true);
    expect(canRemoveStory(board)).toBe(true);
  });
});
