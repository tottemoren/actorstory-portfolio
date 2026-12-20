// 保存していない見開きを、この端末（localStorage）に退避する（設計ルール A1 の「フロントで気をつける」）。
// ログインの期限が切れても、タブを閉じても、同じ漫画を開き直せば続きから戻せる。
// 利用者ごとに分ける（同じ端末で別の人がログインしても、ほかの人の書きかけを読まない）

import type { DraftSpread } from "./mangaEditorReducer";
import { type EditorSpread, toSpreadItemsInput } from "./canvasConvert";

type Draft = { savedAt: string; spreads: DraftSpread[] };

// 利用者が分からないとき（ログインの期限が切れて、利用者の情報が消えた直後など）は、読みも書きもしない。
// 「undefined」の名前で退避すると、誰の書きかけか分からなくなるため
function keyOf(userId: number, mangaId: number): string | null {
  return Number.isInteger(userId) && userId > 0 ? `mangaDraft:${userId}:${mangaId}` : null;
}

export function saveDraft(userId: number, mangaId: number, spreads: EditorSpread[]): boolean {
  const draft: Draft = {
    savedAt: new Date().toISOString(),
    spreads: spreads.map((spread) => ({ spreadId: spread.id, ...toSpreadItemsInput(spread) })),
  };
  const key = keyOf(userId, mangaId);
  if (!key) {
    return false;
  }
  try {
    localStorage.setItem(key, JSON.stringify(draft));
    return true;
  } catch {
    // 端末の保存場所がいっぱい・使えないときは、退避できなかったことだけを返す
    return false;
  }
}

export function loadDraft(userId: number, mangaId: number): DraftSpread[] | null {
  const key = keyOf(userId, mangaId);
  if (!key) {
    return null;
  }
  try {
    const raw = localStorage.getItem(key);
    if (!raw) {
      return null;
    }
    const draft = JSON.parse(raw) as Draft;
    return Array.isArray(draft.spreads) && draft.spreads.length > 0 ? draft.spreads : null;
  } catch {
    return null;
  }
}

export function clearDraft(userId: number, mangaId: number): void {
  const key = keyOf(userId, mangaId);
  if (!key) {
    return;
  }
  try {
    localStorage.removeItem(key);
  } catch {
    // 消せなくても、次に開いたときに「戻す・捨てる」を選べる
  }
}
