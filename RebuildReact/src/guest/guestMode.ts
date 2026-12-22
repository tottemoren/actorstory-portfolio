// お試しモード（登録せずに試す。要件 REQ-011 の前倒し）の入り口と出口。
// お試し中は、src/api の呼び出し先がサーバーではなく、ブラウザのメモリの中のお試し用データ（guestServer.ts）になる。
// 印はタブの間だけ（sessionStorage）覚える。データはメモリにだけあるので、再読み込みすると最初の見本に戻る

import type { User } from "../types/User";
import { resetGuestStore } from "./guestServer";

const GUEST_KEY = "guestMode";

// お試し中の利用者。id を 0 にして、漫画作成画面の書きかけの退避（draftStore）を働かせない（端末に残さないため）
export const GUEST_USER: User = { id: 0, username: "お試し", profileImageUrl: null };

export function isGuestMode(): boolean {
  try {
    return sessionStorage.getItem(GUEST_KEY) === "1";
  } catch {
    return false;
  }
}

export function startGuestMode(): void {
  resetGuestStore();
  sessionStorage.setItem(GUEST_KEY, "1");
}

export function endGuestMode(): void {
  sessionStorage.removeItem(GUEST_KEY);
  resetGuestStore();
}
