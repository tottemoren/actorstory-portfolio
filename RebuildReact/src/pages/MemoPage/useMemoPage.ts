// アイデア帳の画面のデータ（設計ルール P2：画面ごとに読み込む）。
// 右の一覧（自分のアイデア帳）と、真ん中に開いている欄（3つまで）を持つ

import { useCallback, useEffect, useRef, useState } from "react";

import { ApiError } from "../../api/http";
import * as memoThemeApi from "../../api/memoThemes";
import * as memoApi from "../../api/memos";
import type { Memo } from "../../types/Memo";
import type { MemoTheme } from "../../types/MemoTheme";
import { messageFor } from "../../utils/messages";
import {
  emptySlot,
  loadSlots,
  MAX_SLOTS,
  MAX_SLOTS_NARROW,
  type MemoFields,
  type MemoSlot,
  NARROW_QUERY,
  slotOf,
  storeSlots,
  withoutTheme,
} from "./memoSlot";

// 辞書に文章がある code（通信できない・見つからないなど）だけを出し、それ以外は fallback の文章にする
function codeOf(error: unknown, fallback: string): string {
  if (!(error instanceof ApiError) || error.code === "REQUEST_FAILED") return fallback;
  return messageFor(error.code) === error.code ? fallback : error.code;
}

function useIsNarrow(): boolean {
  const [query] = useState(() => (typeof window.matchMedia === "function" ? window.matchMedia(NARROW_QUERY) : null));
  const [isNarrow, setIsNarrow] = useState(query?.matches ?? false);
  useEffect(() => {
    if (!query) return;
    const onChange = () => setIsNarrow(query.matches);
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, [query]);
  return isNarrow;
}

// openOnLoad：ホームの「編集」から来たときに、読み込みの後で開くアイデア帳の id
export function useMemoPage(openOnLoad: number | null = null) {
  const [memos, setMemos] = useState<Memo[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [slots, setSlots] = useState<MemoSlot[]>(loadSlots);
  // 一覧から開こうとしたが、開ける欄が無かったとき
  const [isFull, setIsFull] = useState(false);
  // すでに開いているアイデア帳を開こうとしたときに、その欄を光らせる
  const [flashKey, setFlashKey] = useState<string | null>(null);
  const flashTimer = useRef<number | undefined>(undefined);
  const maxSlots = useIsNarrow() ? MAX_SLOTS_NARROW : MAX_SLOTS;
  const [openFailed, setOpenFailed] = useState(false);
  // 選べるテーマ（決まった7つ → 自分のテーマ）。読めなくても、アイデア帳は書ける（選ぶ所に「なし」と今のテーマだけが出る）
  const [themes, setThemes] = useState<MemoTheme[]>([]);

  useEffect(() => {
    let active = true;
    memoThemeApi
      .listMemoThemes()
      .then((list) => {
        if (!active) return;
        setThemes(list);
        // 書きかけを戻した欄のテーマが、ほかの所で消されていたら「なし」にする（消えたテーマを送ると保存できないため）
        const ids = new Set(list.map((theme) => theme.id));
        const gone = (id: number | null) => id !== null && !ids.has(id);
        setSlots((current) =>
          current.map((slot) => {
            let next = slot;
            if (gone(next.themeId)) next = withoutTheme(next, next.themeId as number);
            if (gone(next.saved.themeId)) next = withoutTheme(next, next.saved.themeId as number);
            return next;
          })
        );
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  // 読み込みの後で開くために、いちばん新しい open を覚えておく（下で open を作った後に入れる）
  const openRef = useRef<(memo: Memo) => void>(() => {});

  useEffect(() => {
    let active = true;
    memoApi
      .listMemos()
      .then((list) => {
        if (!active) return;
        setMemos(list);
        // 書きかけを戻した欄のうち、ほかの所で消されたアイデア帳は、新しいアイデア帳として残す（書いた文字を失わないため）
        const ids = new Set(list.map((memo) => memo.id));
        setSlots((current) => current.map((slot) => (slot.id !== null && !ids.has(slot.id) ? { ...slot, id: null } : slot)));
        // 欄がいっぱいのときは、一覧から開くときと同じく「◯つまで」と知らせる（欄は勝手に閉じない）
        if (openOnLoad === null) return;
        const memo = list.find((item) => item.id === openOnLoad);
        if (memo) openRef.current(memo);
        else setOpenFailed(true);
      })
      .catch(() => active && setLoadFailed(true))
      .finally(() => active && setIsLoading(false));
    return () => {
      active = false;
    };
  }, [openOnLoad]);

  useEffect(() => storeSlots(slots), [slots]);
  useEffect(() => () => window.clearTimeout(flashTimer.current), []);

  const patchSlot = useCallback((key: string, patch: (slot: MemoSlot) => MemoSlot) => {
    setSlots((current) => current.map((slot) => (slot.key === key ? patch(slot) : slot)));
  }, []);

  const flash = useCallback((key: string) => {
    setFlashKey(key);
    window.clearTimeout(flashTimer.current);
    flashTimer.current = window.setTimeout(() => setFlashKey(null), 1200);
  }, []);

  // 一覧のアイデア帳を開く。replaceKey があれば、その欄と入れ替える（ドラッグで欄に落としたとき）
  const open = useCallback(
    (memo: Memo, replaceKey?: string) => {
      setIsFull(false);
      const opened = slots.find((slot) => slot.id === memo.id);
      if (opened) {
        flash(opened.key);
        return;
      }
      if (replaceKey) {
        setSlots((current) => current.map((slot) => (slot.key === replaceKey ? slotOf(memo) : slot)));
      } else if (slots.length < maxSlots) {
        setSlots((current) => [...current, slotOf(memo)]);
      } else {
        setIsFull(true);
      }
    },
    [slots, maxSlots, flash]
  );

  useEffect(() => {
    openRef.current = open;
  });

  const addNew = useCallback(() => {
    setIsFull(false);
    setSlots((current) => (current.length < maxSlots ? [...current, emptySlot()] : current));
  }, [maxSlots]);

  const close = useCallback((key: string) => {
    setIsFull(false);
    setSlots((current) => current.filter((slot) => slot.key !== key));
  }, []);

  const update = useCallback(
    (key: string, fields: Partial<MemoFields>) =>
      patchSlot(key, (slot) => ({ ...slot, ...fields, errorCode: null, savedNotice: false })),
    [patchSlot]
  );

  const save = useCallback(
    async (key: string) => {
      const slot = slots.find((s) => s.key === key);
      if (!slot || slot.isSaving) return;
      if (!slot.title.trim() || !slot.content.trim()) {
        patchSlot(key, (s) => ({ ...s, errorCode: "MEMO_REQUIRED", savedNotice: false }));
        return;
      }
      const sent: MemoFields = {
        title: slot.title,
        content: slot.content,
        writingDirection: slot.writingDirection,
        themeId: slot.themeId,
      };
      patchSlot(key, (s) => ({ ...s, isSaving: true, errorCode: null, savedNotice: false }));
      try {
        const memo = slot.id === null ? await memoApi.createMemo(sent) : await memoApi.updateMemo(slot.id, sent);
        // 保存の通信の間に書き足した文字は残す（残っていれば「保存していない変更」になる）
        patchSlot(key, (s) => ({ ...s, id: memo.id, saved: sent, isSaving: false, savedNotice: true }));
        setMemos((current) =>
          current.some((m) => m.id === memo.id)
            ? current.map((m) => (m.id === memo.id ? memo : m))
            : [memo, ...current]
        );
      } catch (error) {
        patchSlot(key, (s) => ({ ...s, isSaving: false, errorCode: codeOf(error, "MEMO_SAVE_FAILED") }));
      }
    },
    [slots, patchSlot]
  );

  // 消したアイデア帳を開いている欄も閉じる。失敗したら投げる（確認の窓に理由を出す）
  const remove = useCallback(async (memo: Memo) => {
    await memoApi.deleteMemo(memo.id);
    setMemos((current) => current.filter((m) => m.id !== memo.id));
    setSlots((current) => current.filter((slot) => slot.id !== memo.id));
  }, []);

  // テーマを足す・直す・消す窓で変えた後の一覧を受け取り、名前を直したテーマは、一覧のアイデア帳にも写す
  const applyThemes = useCallback((next: MemoTheme[]) => {
    setThemes(next);
    const byId = new Map(next.map((theme) => [theme.id, theme]));
    setMemos((current) =>
      current.map((memo) => {
        const theme = memo.theme ? byId.get(memo.theme.id) : undefined;
        return theme && memo.theme && theme.name !== memo.theme.name ? { ...memo, theme: { ...memo.theme, name: theme.name } } : memo;
      })
    );
  }, []);

  // 消したテーマのアイデア帳は、サーバーで「なし」に戻っている。一覧と、開いている欄も合わせる
  const themeRemoved = useCallback((themeId: number) => {
    setThemes((current) => current.filter((theme) => theme.id !== themeId));
    setMemos((current) => current.map((memo) => (memo.theme?.id === themeId ? { ...memo, theme: null } : memo)));
    setSlots((current) => current.map((slot) => withoutTheme(slot, themeId)));
  }, []);

  return {
    memos,
    themes,
    applyThemes,
    themeRemoved,
    isLoading,
    loadFailed,
    slots,
    maxSlots,
    isFull,
    flashKey,
    open,
    addNew,
    close,
    update,
    save,
    remove,
    clearFull: () => setIsFull(false),
    openFailed,
    clearOpenFailed: () => setOpenFailed(false),
  };
}
