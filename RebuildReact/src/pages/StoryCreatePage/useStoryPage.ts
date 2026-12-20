// ストーリー画面のデータ（設計ルール P2：画面ごとに読み込む）。
// 右の一覧（自分のストーリー・アイデア帳）と、左の入力欄で作っている・直しているストーリー（draft）を持つ

import { useCallback, useEffect, useRef, useState } from "react";

import { ApiError } from "../../api/http";
import { listMemos } from "../../api/memos";
import * as storyApi from "../../api/stories";
import type { Memo } from "../../types/Memo";
import type { Story } from "../../types/Story";
import { draftOf, EMPTY_DRAFT, isSameDraft, savedLinesOf, type StoryDraft } from "./storyDraft";

function codeOf(error: unknown, fallback: string): string {
  return error instanceof ApiError && error.code !== "REQUEST_FAILED" ? error.code : fallback;
}

function comparable(draft: StoryDraft): StoryDraft {
  return { ...draft, lines: savedLinesOf(draft.lines) };
}

// openOnLoad：ホームの「編集」から来たときに、読み込みの後で開くストーリーの id
export function useStoryPage(openOnLoad: number | null = null) {
  const [stories, setStories] = useState<Story[]>([]);
  const [memos, setMemos] = useState<Memo[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [draft, setDraft] = useState<StoryDraft>(EMPTY_DRAFT);
  // 最後に読み込んだ・保存したときの形。draft と違えば「保存していない変更がある」
  const [saved, setSaved] = useState<StoryDraft>(EMPTY_DRAFT);
  const [isOpening, setIsOpening] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);
  const [titleMissing, setTitleMissing] = useState(false);

  // 読み込みの後で開くために、いちばん新しい open を覚えておく（下で open を作った後に入れる）
  const openRef = useRef<(story: Story) => Promise<void>>(() => Promise.resolve());

  useEffect(() => {
    let active = true;
    Promise.all([storyApi.listStories(), listMemos()])
      .then(([storyList, memoList]) => {
        if (!active) return;
        setStories(storyList);
        setMemos(memoList);
        if (openOnLoad === null) return;
        const story = storyList.find((item) => item.id === openOnLoad);
        if (story) void openRef.current(story);
        else setErrorCode("NOT_FOUND");
      })
      .catch(() => active && setErrorCode("STORY_LOAD_FAILED"))
      .finally(() => active && setIsLoading(false));
    return () => {
      active = false;
    };
  }, [openOnLoad]);

  const isDirty = !isSameDraft(comparable(draft), comparable(saved));

  const reset = useCallback((next: StoryDraft) => {
    setDraft(next);
    setSaved(next);
    setErrorCode(null);
    setSavedNotice(false);
    setTitleMissing(false);
  }, []);

  const startNew = useCallback(() => reset(EMPTY_DRAFT), [reset]);

  // 右の一覧で押したストーリーを、セリフと一緒に左へ読み込む
  const open = useCallback(async (story: Story) => {
    setIsOpening(true);
    setErrorCode(null);
    try {
      reset(draftOf(story, await storyApi.listDialogues(story.id)));
    } catch (error) {
      setErrorCode(codeOf(error, "STORY_OPEN_FAILED"));
    } finally {
      setIsOpening(false);
    }
  }, [reset]);

  useEffect(() => {
    openRef.current = open;
  });

  const update = useCallback((patch: Partial<StoryDraft>) => {
    setDraft((current) => ({ ...current, ...patch }));
    setSavedNotice(false);
    if (patch.title !== undefined && patch.title.trim() !== "") setTitleMissing(false);
  }, []);

  // ストーリーを作る（または置き換える）→ セリフを置き換える、の2回に分けて送る。
  // 保存した後は「編集中」になるので、続けて押しても同じストーリーが2つできない
  const save = useCallback(async () => {
    if (draft.title.trim() === "") {
      setTitleMissing(true);
      return;
    }
    setIsSaving(true);
    setErrorCode(null);
    setSavedNotice(false);
    const input: storyApi.StoryInput = {
      title: draft.title.trim(),
      summary: draft.summary,
      genres: draft.genres,
      writingDirection: draft.writingDirection,
    };
    let story: Story;
    try {
      story = draft.id === null ? await storyApi.createStory(input) : await storyApi.updateStory(draft.id, input);
    } catch (error) {
      setErrorCode(codeOf(error, "STORY_SAVE_FAILED"));
      setIsSaving(false);
      return;
    }
    setStories((current) =>
      current.some((item) => item.id === story.id)
        ? current.map((item) => (item.id === story.id ? story : item))
        : [story, ...current]
    );
    const lines = savedLinesOf(draft.lines);
    try {
      await storyApi.replaceDialogues(story.id, lines);
      // 送っている間に書き足された分は残す（残っていれば「保存していない変更」になる）
      setDraft((current) => ({ ...current, id: story.id }));
      setSaved({ ...draftOf(story, []), lines });
      setSavedNotice(true);
    } catch {
      // ストーリーは保存できたので、次の「保存」が置き換えになるよう、編集中にだけする（セリフは変更が残ったまま）
      setDraft((current) => ({ ...current, id: story.id }));
      setSaved((current) => ({ ...draftOf(story, []), lines: current.id === story.id ? current.lines : [] }));
      setErrorCode("STORY_LINES_SAVE_FAILED");
    } finally {
      setIsSaving(false);
    }
  }, [draft]);

  // 消せたら一覧から外す。開いていたストーリーなら、新しく作る形に戻す。失敗したら投げ直す（確認の窓に出すため）
  const remove = useCallback(
    async (storyId: number) => {
      await storyApi.deleteStory(storyId);
      setStories((current) => current.filter((story) => story.id !== storyId));
      if (draft.id === storyId) reset(EMPTY_DRAFT);
    },
    [draft.id, reset]
  );

  return {
    stories,
    memos,
    isLoading,
    draft,
    isDirty,
    isOpening,
    isSaving,
    errorCode,
    clearError: () => setErrorCode(null),
    savedNotice,
    titleMissing,
    startNew,
    open,
    update,
    save,
    remove,
  };
}
