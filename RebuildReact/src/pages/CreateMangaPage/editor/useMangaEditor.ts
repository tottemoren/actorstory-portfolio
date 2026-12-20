// 漫画作成画面の、漫画の読み込み・保存・見開きの操作・書きかけの退避をまとめる hook

import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

import { ApiError } from "../../../api/http";
import * as mangaApi from "../../../api/mangas";
import type { MangaDetail } from "../../../types/Manga";
import { onUnauthorized } from "../../../utils/api";
import { toSpreadItemsInput } from "./canvasConvert";
import { createMangaWithBaseFrames, withBaseFrames } from "./createMangaWithBaseFrames";
import { clearDraft, loadDraft, saveDraft } from "./draftStore";
import { dirtySpreads, initialEditorState, mangaEditorReducer } from "./mangaEditorReducer";

export type EditorMessage = { kind: "error" | "info"; code: string; draftRestored?: boolean };

function codeOf(error: unknown, fallback: string): string {
  return error instanceof ApiError && error.code !== "REQUEST_FAILED" ? error.code : fallback;
}

export function useMangaEditor(userId: number, mangaId: number | null, storyId: number | null) {
  const navigate = useNavigate();
  const [state, dispatch] = useReducer(mangaEditorReducer, initialEditorState);
  const [isLoading, setIsLoading] = useState(mangaId !== null || storyId !== null);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState<EditorMessage | null>(null);
  // 作成の途中の約束（Promise）。開発中の StrictMode では effect が2回動くので、作成の POST を1回にまとめる
  const creatingRef = useRef<{ storyId: number; promise: Promise<MangaDetail> } | null>(null);
  // ログイン画面へ移る途中は、「このページを離れますか？」を出さない（書きかけは退避済み）
  const leavingForLoginRef = useRef(false);

  // ストーリーを選んだ状態で開かれたら、その場で漫画を作り、漫画の URL に置き換える（CreateManga.md 2章）
  useEffect(() => {
    if (mangaId !== null || storyId === null) {
      return;
    }
    let active = true;
    if (creatingRef.current?.storyId !== storyId) {
      creatingRef.current = { storyId, promise: createMangaWithBaseFrames({ storyId }) };
    }
    creatingRef.current.promise
      .then((manga) => active && navigate(`/CreateMangaPage?mangaId=${manga.id}`, { replace: true }))
      .catch(() => {
        if (active) {
          setMessage({ kind: "error", code: "MANGA_START_CREATE_FAILED" });
          setIsLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [mangaId, storyId, navigate]);

  useEffect(() => {
    if (mangaId === null) {
      return;
    }
    let active = true;
    mangaApi
      .getManga(mangaId)
      .then((manga) => {
        if (!active) {
          return;
        }
        dispatch({ type: "loaded", manga });
        const draft = loadDraft(userId, mangaId);
        if (draft) {
          dispatch({ type: "draftRestored", spreads: draft });
          setMessage({ kind: "info", code: "EDITOR_DRAFT_RESTORED", draftRestored: true });
        }
      })
      .catch(() => active && setMessage({ kind: "error", code: "EDITOR_LOAD_FAILED" }))
      .finally(() => active && setIsLoading(false));
    return () => {
      active = false;
    };
  }, [userId, mangaId]);

  const unsaved = dirtySpreads(state);
  const hasUnsaved = unsaved.length > 0;

  // 保存していない見開きがあれば、変わるたびに端末へ退避する。全部保存できたら消す
  useEffect(() => {
    if (state.mangaId === null) {
      return;
    }
    if (hasUnsaved) {
      saveDraft(userId, state.mangaId, unsaved);
    } else {
      clearDraft(userId, state.mangaId);
    }
    // unsaved は state から毎回作り直すので、元になる state.spreads と版の番号で見張る
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, state.mangaId, state.spreads, state.revisions, state.savedRevisions]);

  // ログインの期限が切れたとき（apiFetch が 401 を受けたとき）に、書きかけが退避済みかを知らせる。
  // 退避は上で変わるたびに済ませているので、ここでは残っているかを確かめるだけ
  useEffect(
    () =>
      onUnauthorized(() => {
        leavingForLoginRef.current = true;
        return state.mangaId !== null && loadDraft(userId, state.mangaId) !== null;
      }),
    [userId, state.mangaId]
  );

  // 保存していない変更があるまま画面を離れるときは、ブラウザの確認を出す（CreateManga.md 4.4）
  useEffect(() => {
    if (!hasUnsaved) {
      return;
    }
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!leavingForLoginRef.current) {
        event.preventDefault();
      }
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [hasUnsaved]);

  const save = async () => {
    setIsSaving(true);
    setMessage(null);
    let failure: string | null = null;
    // 変更のあった見開きごとに保存する。失敗した見開きは「保存していない」のまま残す（manga.md の保存の単位）
    for (const spread of unsaved) {
      const revision = state.revisions[spread.id] ?? 0;
      try {
        const saved = await mangaApi.saveSpreadItems(spread.id, toSpreadItemsInput(spread));
        dispatch({ type: "spreadSaved", spread: saved, revision });
      } catch (error) {
        failure = codeOf(error, "EDITOR_SAVE_FAILED");
      }
    }
    setIsSaving(false);
    setMessage(failure ? { kind: "error", code: failure } : { kind: "info", code: "EDITOR_SAVED" });
  };

  // 書きかけを捨てて、サーバーの今の内容を読み直す（開いた後にタイトルを変えた・保存した分も反映するため）
  const discardDraft = useCallback(async () => {
    if (state.mangaId === null) {
      return;
    }
    clearDraft(userId, state.mangaId);
    setMessage(null);
    try {
      dispatch({ type: "loaded", manga: await mangaApi.getManga(state.mangaId) });
    } catch {
      setMessage({ kind: "error", code: "EDITOR_LOAD_FAILED" });
    }
  }, [userId, state.mangaId]);

  const rename = useCallback(
    async (title: string) => {
      if (state.mangaId === null || title === state.title) {
        return;
      }
      try {
        const renamed = await mangaApi.renameManga(state.mangaId, title);
        dispatch({ type: "renamed", title: renamed.title });
      } catch {
        setMessage({ kind: "error", code: "EDITOR_RENAME_FAILED" });
      }
    },
    [state.mangaId, state.title]
  );

  // 見開きの追加・削除・並び替えは、すぐサーバーに送り、成功してから画面を変える
  const runSpreadChange = useCallback(async (change: () => Promise<void>) => {
    setMessage(null);
    try {
      await change();
    } catch (error) {
      setMessage({ kind: "error", code: codeOf(error, "EDITOR_SPREAD_FAILED") });
    }
  }, []);

  const addSpread = useCallback(
    () =>
      runSpreadChange(async () => {
        if (state.episodeId === null) return;
        const added = await mangaApi.addSpread(state.episodeId);
        dispatch({ type: "spreadAdded", spread: await withBaseFrames(added) });
      }),
    [runSpreadChange, state.episodeId]
  );

  const removeSpread = useCallback(
    (spreadId: number) =>
      runSpreadChange(async () => {
        await mangaApi.deleteSpread(spreadId);
        dispatch({ type: "spreadRemoved", spreadId });
      }),
    [runSpreadChange]
  );

  const reorderSpreads = useCallback(
    (spreadIds: number[]) =>
      runSpreadChange(async () => {
        if (state.episodeId === null) return;
        dispatch({ type: "spreadsReordered", episode: await mangaApi.reorderSpreads(state.episodeId, spreadIds) });
      }),
    [runSpreadChange, state.episodeId]
  );

  return {
    state,
    dispatch,
    isLoading,
    isSaving,
    hasUnsaved,
    message,
    clearMessage: () => setMessage(null),
    save,
    discardDraft,
    rename,
    addSpread,
    removeSpread,
    reorderSpreads,
  };
}
