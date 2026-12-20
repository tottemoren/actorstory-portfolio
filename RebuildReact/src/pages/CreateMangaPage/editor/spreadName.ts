import { messageFor } from "../../../utils/messages";

// 見開きの名前「1–2 ページ」。ページ番号は保存せず、表示のときに数える（設計ルール M10）
export function spreadName(index: number): string {
  return messageFor("EDITOR_SPREAD_NAME", { from: index * 2 + 1, to: index * 2 + 2 });
}
