// ジャンルの入力（3つまで）。入力して Enter（または「、」「,」）で札になり、× で外す。
// 入力中は、サーバーから候補（3人以上が使っている名前と、自分が使った名前）を出す。表記ゆれが同じものは2つ入れない

import "./GenreInput.css";

import { useEffect, useId, useState } from "react";

import { suggestGenres } from "../../api/stories";
import { displayGenre, normalizeGenre } from "../../utils/genreNames";
import { isComposing } from "../../utils/isComposing";
import { messageFor } from "../../utils/messages";

const MAX_GENRES = 3;
const MAX_LENGTH = 50;
// 打つたびに問い合わせないよう、手が止まってから聞く
const SUGGEST_DELAY_MS = 250;

type GenreInputProps = {
  value: string[];
  onChange: (genres: string[]) => void;
};

function GenreInput({ value, onChange }: GenreInputProps) {
  const [text, setText] = useState("");
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const listId = useId();
  const full = value.length >= MAX_GENRES;

  useEffect(() => {
    const query = displayGenre(text);
    if (!query || full) {
      return;
    }
    let cancelled = false;
    const timer = setTimeout(() => {
      suggestGenres(query)
        .then((names) => {
          if (!cancelled) setSuggestions(names);
        })
        .catch(() => {
          // 候補が出なくても入力はできる
          if (!cancelled) setSuggestions([]);
        });
    }, SUGGEST_DELAY_MS);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [text, full]);

  const taken = new Set(value.map(normalizeGenre));
  const shown = displayGenre(text) && !full ? suggestions.filter((name) => !taken.has(normalizeGenre(name))) : [];

  const add = (raw: string) => {
    const name = displayGenre(raw);
    if (!name) return;
    if (name.length > MAX_LENGTH) {
      setError(messageFor("GENRE_TOO_LONG"));
      return;
    }
    setError(null);
    setText("");
    setSuggestions([]);
    if (full || taken.has(normalizeGenre(name))) return;
    onChange([...value, name]);
  };

  const remove = (index: number) => {
    onChange(value.filter((_, i) => i !== index));
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    // 日本語の変換を確定する Enter では、札にしない
    if (isComposing(event)) return;
    if (event.key === "Enter" || event.key === "," || event.key === "、") {
      event.preventDefault();
      add(text);
    } else if (event.key === "Backspace" && text === "" && value.length > 0) {
      remove(value.length - 1);
    }
  };

  return (
    <div className="GenreInput">
      <div className="GenreInput-box">
        {value.map((name, index) => (
          <span key={normalizeGenre(name)} className="GenreInput-chip">
            {name}
            <button
              type="button"
              className="GenreInput-chip-remove"
              aria-label={messageFor("GENRE_REMOVE", { name })}
              onClick={() => remove(index)}
            >
              ×
            </button>
          </span>
        ))}
        {full ? (
          <span className="GenreInput-full">{messageFor("GENRE_FULL")}</span>
        ) : (
          <input
            className="GenreInput-text"
            type="text"
            aria-label={messageFor("GENRE_LABEL")}
            aria-autocomplete="list"
            aria-controls={shown.length > 0 ? listId : undefined}
            placeholder={value.length === 0 ? messageFor("GENRE_PLACEHOLDER") : ""}
            value={text}
            onChange={(event) => setText(event.target.value)}
            onKeyDown={handleKeyDown}
            onBlur={() => add(text)}
          />
        )}
      </div>
      {shown.length > 0 && (
        <ul id={listId} className="GenreInput-suggestions" aria-label={messageFor("GENRE_SUGGESTIONS")}>
          {shown.map((name) => (
            <li key={name}>
              <button
                type="button"
                className="GenreInput-suggestion"
                // 入力欄から外れる前に選べるよう、押した瞬間に入れる
                onMouseDown={(event) => {
                  event.preventDefault();
                  add(name);
                }}
              >
                {name}
              </button>
            </li>
          ))}
        </ul>
      )}
      {error && <p className="GenreInput-error" role="alert">{error}</p>}
    </div>
  );
}

export default GenreInput;
