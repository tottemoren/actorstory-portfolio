import type { KeyboardEvent as ReactKeyboardEvent } from "react";

/**
 * 日本語入力などで、変換の途中のキー操作かどうか。
 * 変換を確定する Enter や、変換をやめる Escape で、欄の確定や画面の操作が動かないようにするために使う。
 * Safari では、確定の Enter の keydown で isComposing が false になり、keyCode が 229 になることがあるので、両方を見る。
 */
export function isComposing(event: KeyboardEvent | ReactKeyboardEvent): boolean {
  const native = "nativeEvent" in event ? event.nativeEvent : event;
  return native.isComposing || native.keyCode === 229;
}
