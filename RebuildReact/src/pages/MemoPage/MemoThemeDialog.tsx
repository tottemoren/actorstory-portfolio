// 自分のテーマを足す・名前を変える・消す窓（2026-12-12 に利用者と決めた）。
// 最初からある7つは並べず、変えられないことだけを伝える。消す前に、そのテーマのアイデア帳の数を出す

import "./MemoThemeDialog.css";

import { type FormEvent, useEffect, useRef, useState } from "react";

import { ApiError } from "../../api/http";
import * as memoThemeApi from "../../api/memoThemes";
import Dialog from "../../components/Dialog/Dialog";
import Notice from "../../components/Notice/Notice";
import type { MemoTheme } from "../../types/MemoTheme";
import { themeName } from "../../utils/memoTheme";
import { messageFor } from "../../utils/messages";

// サーバーと同じ決まり（docs/05-api/specifications/memo-themes.md）
const MAX_NAME_LENGTH = 20;
const MAX_OWN_THEMES = 30;

type MemoThemeDialogProps = {
  // 変えた後の一覧（数を含む）を、画面に渡す
  onChange: (themes: MemoTheme[]) => void;
  onRemoved: (themeId: number) => void;
  onClose: () => void;
};

type Editing = { kind: "rename"; theme: MemoTheme; name: string } | { kind: "delete"; theme: MemoTheme };

function lengthOf(text: string): number {
  return [...text].length;
}

// 名前の間違いは、送る前に画面で知らせる（空・長すぎ）
function nameError(name: string): string | null {
  const trimmed = name.trim();
  if (!trimmed) return messageFor("MEMO_THEME_NAME_REQUIRED");
  if (lengthOf(trimmed) > MAX_NAME_LENGTH) return messageFor("MEMO_THEME_NAME_TOO_LONG", { max: MAX_NAME_LENGTH });
  return null;
}

function failureOf(error: unknown, fallback: string): string {
  if (error instanceof ApiError && messageFor(error.code) !== error.code && error.code !== "REQUEST_FAILED") {
    return messageFor(error.code);
  }
  return messageFor(fallback);
}

function MemoThemeDialog({ onChange, onRemoved, onClose }: MemoThemeDialogProps) {
  const [themes, setThemes] = useState<MemoTheme[] | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [newName, setNewName] = useState("");
  const [editing, setEditing] = useState<Editing | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  // 親が毎回新しい関数を渡しても、開いたときの1回だけ読む
  const onChangeRef = useRef(onChange);
  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  // 数（何件のアイデア帳が使っているか）を新しくするため、開くたびに読み直す
  useEffect(() => {
    let active = true;
    memoThemeApi
      .listMemoThemes()
      .then((list) => {
        if (!active) return;
        setThemes(list);
        onChangeRef.current(list);
      })
      .catch(() => active && setLoadFailed(true));
    return () => {
      active = false;
    };
  }, []);

  const fixed = themes?.filter((theme) => theme.code) ?? [];
  const own = themes?.filter((theme) => !theme.code) ?? [];

  const commit = (next: MemoTheme[]) => {
    setThemes(next);
    onChange(next);
  };

  const run = async (task: () => Promise<void>, fallback: string) => {
    setIsBusy(true);
    setError(null);
    try {
      await task();
    } catch (caught) {
      setError(failureOf(caught, fallback));
    } finally {
      setIsBusy(false);
    }
  };

  const add = (event: FormEvent) => {
    event.preventDefault();
    if (!themes || isBusy) return;
    const invalid = nameError(newName);
    if (invalid) {
      setError(invalid);
      return;
    }
    void run(async () => {
      const created = await memoThemeApi.createMemoTheme(newName.trim());
      commit([...themes, created]);
      setNewName("");
    }, "MEMO_THEME_SAVE_FAILED");
  };

  const rename = (event: FormEvent) => {
    event.preventDefault();
    if (!themes || editing?.kind !== "rename" || isBusy) return;
    const invalid = nameError(editing.name);
    if (invalid) {
      setError(invalid);
      return;
    }
    void run(async () => {
      const renamed = await memoThemeApi.renameMemoTheme(editing.theme.id, editing.name.trim());
      commit(themes.map((theme) => (theme.id === renamed.id ? renamed : theme)));
      setEditing(null);
    }, "MEMO_THEME_SAVE_FAILED");
  };

  const remove = (theme: MemoTheme) => {
    if (!themes || isBusy) return;
    void run(async () => {
      await memoThemeApi.deleteMemoTheme(theme.id);
      setThemes(themes.filter((item) => item.id !== theme.id));
      onRemoved(theme.id);
      setEditing(null);
    }, "MEMO_THEME_DELETE_FAILED");
  };

  return (
    <Dialog title={messageFor("MEMO_THEME_DIALOG_TITLE")} onClose={onClose}>
      {loadFailed && <Notice kind="error">{messageFor("MEMO_THEME_LOAD_FAILED")}</Notice>}
      {themes && (
        <div className="MemoThemeDialog">
          <p className="MemoThemeDialog-hint">
            {messageFor("MEMO_THEME_FIXED_HINT", { names: fixed.map(themeName).join("・") })}
          </p>

          {own.length === 0 ? (
            <p className="MemoThemeDialog-empty">{messageFor("MEMO_THEME_OWN_EMPTY")}</p>
          ) : (
            <ul className="MemoThemeDialog-list">
              {own.map((theme) => (
                <li key={theme.id} className="MemoThemeDialog-row">
                  {editing?.kind === "rename" && editing.theme.id === theme.id ? (
                    <form className="MemoThemeDialog-rename" onSubmit={rename}>
                      <input
                        type="text"
                        className="MemoThemeDialog-input"
                        aria-label={messageFor("MEMO_THEME_NAME_OF", { name: theme.name })}
                        value={editing.name}
                        maxLength={MAX_NAME_LENGTH * 2}
                        autoFocus
                        onChange={(event) => setEditing({ ...editing, name: event.target.value })}
                      />
                      <button type="submit" className="MemoThemeDialog-button is-primary" disabled={isBusy}>
                        {messageFor("MEMO_SAVE")}
                      </button>
                      <button type="button" className="MemoThemeDialog-button" onClick={() => setEditing(null)}>
                        {messageFor("CANCEL")}
                      </button>
                    </form>
                  ) : (
                    <>
                      <span className="MemoThemeDialog-name">{theme.name}</span>
                      <span className="MemoThemeDialog-count">
                        {messageFor("MEMO_THEME_COUNT", { count: theme.memoCount })}
                      </span>
                      <button
                        type="button"
                        className="MemoThemeDialog-button"
                        aria-label={messageFor("MEMO_THEME_RENAME_OF", { name: theme.name })}
                        onClick={() => {
                          setError(null);
                          setEditing({ kind: "rename", theme, name: theme.name });
                        }}
                      >
                        {messageFor("MEMO_THEME_RENAME")}
                      </button>
                      <button
                        type="button"
                        className="MemoThemeDialog-button is-danger"
                        aria-label={messageFor("MEMO_THEME_DELETE_OF", { name: theme.name })}
                        onClick={() => {
                          setError(null);
                          setEditing({ kind: "delete", theme });
                        }}
                      >
                        {messageFor("DELETE")}
                      </button>
                    </>
                  )}
                  {editing?.kind === "delete" && editing.theme.id === theme.id && (
                    <div className="MemoThemeDialog-confirm" role="alertdialog" aria-label={messageFor("MEMO_THEME_DELETE_OF", { name: theme.name })}>
                      <p>{messageFor("MEMO_THEME_DELETE_CONFIRM", { name: theme.name, count: theme.memoCount })}</p>
                      <div className="MemoThemeDialog-confirm-actions">
                        <button type="button" className="MemoThemeDialog-button" onClick={() => setEditing(null)}>
                          {messageFor("CANCEL")}
                        </button>
                        <button
                          type="button"
                          className="MemoThemeDialog-button is-danger-strong"
                          disabled={isBusy}
                          onClick={() => remove(theme)}
                        >
                          {messageFor("DELETE")}
                        </button>
                      </div>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}

          {own.length < MAX_OWN_THEMES ? (
            <form className="MemoThemeDialog-add" onSubmit={add}>
              <input
                type="text"
                className="MemoThemeDialog-input"
                placeholder={messageFor("MEMO_THEME_NEW_NAME", { max: MAX_NAME_LENGTH })}
                aria-label={messageFor("MEMO_THEME_NEW_NAME", { max: MAX_NAME_LENGTH })}
                value={newName}
                maxLength={MAX_NAME_LENGTH * 2}
                onChange={(event) => setNewName(event.target.value)}
              />
              <button type="submit" className="MemoThemeDialog-button is-primary" disabled={isBusy}>
                {messageFor("MEMO_THEME_ADD")}
              </button>
            </form>
          ) : (
            <p className="MemoThemeDialog-hint">{messageFor("THEME_LIMIT_EXCEEDED")}</p>
          )}

          {error && <Notice kind="error">{error}</Notice>}
        </div>
      )}
    </Dialog>
  );
}

export default MemoThemeDialog;
