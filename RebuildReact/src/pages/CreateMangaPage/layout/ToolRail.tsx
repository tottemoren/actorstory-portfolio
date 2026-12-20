// 編集アイコンの欄（CreateManga.md 3章 No.5）。原稿の周りの作業スペースの左端に、縦1列で並べる。
// 原稿を広く使うため、文字ではなくアイコンにし、名前はマウスを乗せたときと画面の読み上げで伝える。
// role は toolbar ではなく group にする（toolbar は矢印キーで道具を移る決まりがあり、それを作っていないため。ボタンは Tab で順に移る）

import "./ToolRail.css";

import type { ReactNode } from "react";

export type Tool = {
  key: string;
  label: string;
  icon: ReactNode;
  disabled?: boolean;
  // 押したままの状態（モード）があるボタン。true のときは押されている見た目にする
  pressed?: boolean;
  onClick: () => void;
};

type ToolRailProps = {
  label: string;
  tools: Tool[];
};

function ToolRail({ label, tools }: ToolRailProps) {
  return (
    <div className="ToolRail" role="group" aria-label={label}>
      {tools.map((tool) => (
        <button
          key={tool.key}
          type="button"
          className="ToolRail-button"
          aria-label={tool.label}
          data-tooltip={tool.label}
          disabled={tool.disabled}
          aria-pressed={tool.pressed}
          onClick={tool.onClick}
        >
          {tool.icon}
        </button>
      ))}
    </div>
  );
}

export default ToolRail;
