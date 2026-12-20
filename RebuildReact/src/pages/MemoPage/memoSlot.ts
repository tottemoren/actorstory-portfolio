// 真ん中の欄（開いているアイデア帳）1つぶんの形と、その計算

import type { Memo, WritingDirection } from "../../types/Memo";

export type MemoFields = {
  title: string;
  content: string;
  writingDirection: WritingDirection;
  // テーマの id。null は「なし」
  themeId: number | null;
};

export type MemoSlot = MemoFields & {
  // 欄を見分けるための番号（まだ保存していない新しいアイデア帳にも要るので、id とは別に持つ）
  key: string;
  // 保存済みのアイデア帳の id。新しく作った欄は、最初の保存まで null
  id: number | null;
  // 最後に開いた・保存したときの中身。今の中身と違えば「保存していない変更がある」
  saved: MemoFields;
  isSaving: boolean;
  errorCode: string | null;
  savedNotice: boolean;
};

// 同時に開ける数。画面が狭いときは2つまで（questions.md の 1。2026-12-09 に利用者と決めた）
export const MAX_SLOTS = 3;
export const MAX_SLOTS_NARROW = 2;
export const NARROW_QUERY = "(max-width: 1099px)";

// ドラッグで運ぶ物の種類。ほかの画面のドラッグ（素材など）と混ざらないよう、専用の名前にする
export const MEMO_DRAG_TYPE = "application/x-actorstory-memo";

const EMPTY_FIELDS: MemoFields = { title: "", content: "", writingDirection: "horizontal", themeId: null };

let nextKey = 0;
function newKey(): string {
  nextKey += 1;
  return `slot-${Date.now()}-${nextKey}`;
}

function fieldsOf(fields: MemoFields): MemoFields {
  return {
    title: fields.title,
    content: fields.content,
    writingDirection: fields.writingDirection,
    // テーマを足す前の書きかけには、この項目が無い
    themeId: typeof fields.themeId === "number" ? fields.themeId : null,
  };
}

export function emptySlot(): MemoSlot {
  return { ...EMPTY_FIELDS, key: newKey(), id: null, saved: EMPTY_FIELDS, isSaving: false, errorCode: null, savedNotice: false };
}

export function slotOf(memo: Memo): MemoSlot {
  const fields = fieldsOf({ ...memo, themeId: memo.theme?.id ?? null });
  return { ...fields, key: newKey(), id: memo.id, saved: fields, isSaving: false, errorCode: null, savedNotice: false };
}

export function isDirty(slot: MemoSlot): boolean {
  return (
    slot.title !== slot.saved.title ||
    slot.content !== slot.saved.content ||
    slot.writingDirection !== slot.saved.writingDirection ||
    slot.themeId !== slot.saved.themeId
  );
}

// 消したテーマを、開いている欄から外す（サーバーでも「なし」に戻っているので、保存済みの中身も「なし」にする）
export function withoutTheme(slot: MemoSlot, themeId: number): MemoSlot {
  const clear = (id: number | null) => (id === themeId ? null : id);
  return { ...slot, themeId: clear(slot.themeId), saved: { ...slot.saved, themeId: clear(slot.saved.themeId) } };
}

// 書きかけの退避（設計ルール A1）。合言葉の期限が切れてログイン画面に移っても、戻ったときに続きから書けるよう、
// 開いていた欄と中身をブラウザのタブの中（sessionStorage）に残す
const DRAFT_KEY = "memoDraft";

type StoredSlot = MemoFields & { id: number | null; saved: MemoFields };

function isFields(value: unknown): value is MemoFields {
  const v = value as MemoFields | null;
  return (
    !!v &&
    typeof v.title === "string" &&
    typeof v.content === "string" &&
    (v.writingDirection === "horizontal" || v.writingDirection === "vertical")
  );
}

export function loadSlots(): MemoSlot[] {
  try {
    const raw = sessionStorage.getItem(DRAFT_KEY);
    const parsed = raw ? (JSON.parse(raw) as { slots?: unknown }) : null;
    // 前の形（欄が2つ並ぶ画面）の書きかけは読まない
    if (!parsed || !Array.isArray(parsed.slots)) return [];
    return parsed.slots
      .filter((s): s is StoredSlot => isFields(s) && isFields((s as StoredSlot).saved))
      .slice(0, MAX_SLOTS)
      .map((s) => ({
        ...fieldsOf(s),
        key: newKey(),
        id: typeof s.id === "number" ? s.id : null,
        saved: fieldsOf(s.saved),
        isSaving: false,
        errorCode: null,
        savedNotice: false,
      }));
  } catch {
    return [];
  }
}

export function storeSlots(slots: MemoSlot[]): void {
  if (slots.length === 0) {
    sessionStorage.removeItem(DRAFT_KEY);
    return;
  }
  const stored: StoredSlot[] = slots.map((s) => ({ ...fieldsOf(s), id: s.id, saved: s.saved }));
  sessionStorage.setItem(DRAFT_KEY, JSON.stringify({ slots: stored }));
}
