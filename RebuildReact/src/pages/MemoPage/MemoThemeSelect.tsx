// 欄のタイトルの下の「テーマ［… ▾］」。なし → 最初からある7つ → 自分で足したテーマ → 「テーマを足す・直す…」の順に並べる

import type { MemoThemeRef } from "../../types/Memo";
import type { MemoTheme } from "../../types/MemoTheme";
import { themeName } from "../../utils/memoTheme";
import { messageFor } from "../../utils/messages";

// 選ぶとテーマを変えずに、足す・直す窓を開く項目
const MANAGE = "manage";

type MemoThemeSelectProps = {
  themeId: number | null;
  themes: MemoTheme[];
  // 一覧に無いとき（テーマを読めなかったなど）に、今のテーマの名前を出すため
  current?: MemoThemeRef | null;
  label: string;
  onChange: (themeId: number | null) => void;
  onManage: () => void;
};

function MemoThemeSelect({ themeId, themes, current, label, onChange, onManage }: MemoThemeSelectProps) {
  const fixed = themes.filter((theme) => theme.code);
  const own = themes.filter((theme) => !theme.code);
  const missing = themeId !== null && !themes.some((theme) => theme.id === themeId) && current?.id === themeId ? current : null;

  return (
    <label className="MemoColumn-theme">
      <span>{messageFor("MEMO_THEME")}</span>
      <select
        className="MemoColumn-theme-select"
        aria-label={label}
        value={themeId === null ? "" : String(themeId)}
        onChange={(event) => {
          const value = event.target.value;
          if (value === MANAGE) {
            onManage();
            return;
          }
          onChange(value === "" ? null : Number(value));
        }}
      >
        <option value="">{messageFor("MEMO_THEME_NONE")}</option>
        {missing && <option value={String(missing.id)}>{themeName(missing)}</option>}
        {fixed.length > 0 && (
          <optgroup label={messageFor("MEMO_THEME_FIXED_GROUP")}>
            {fixed.map((theme) => (
              <option key={theme.id} value={String(theme.id)}>
                {themeName(theme)}
              </option>
            ))}
          </optgroup>
        )}
        {own.length > 0 && (
          <optgroup label={messageFor("MEMO_THEME_OWN_GROUP")}>
            {own.map((theme) => (
              <option key={theme.id} value={String(theme.id)}>
                {theme.name}
              </option>
            ))}
          </optgroup>
        )}
        <option value={MANAGE}>{messageFor("MEMO_THEME_MANAGE")}</option>
      </select>
    </label>
  );
}

export default MemoThemeSelect;
