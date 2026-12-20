// バックエンドの API を呼ぶときの共通の入口。
// ログインで受け取った合言葉（JWT）を、すべての呼び出しに Authorization ヘッダーとして付ける。
// 呼び出し方を1か所にまとめておくと、期限切れのときの扱いなどを後から1か所で足せる。

import { goToLogin } from "./redirect";

const TOKEN_KEY = "authToken";

export function getAuthToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setAuthToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearAuthToken(): void {
  localStorage.removeItem(TOKEN_KEY);
}

// 合言葉が無い・期限切れ・偽物のとき（401）に、ログイン画面で出す知らせの種類
const LOGIN_MESSAGE_KEY = "loginMessage";

// ログイン・登録には合言葉を付けない。期限切れの合言葉が残っていると、サーバーがそれを偽物として 401 にし、
// ログインそのものができなくなるため
const PATHS_WITHOUT_TOKEN = new Set(["/api/auth/login", "/api/auth/register"]);

export function apiFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers);
  const token = getAuthToken();

  if (token && !headers.has("Authorization") && !PATHS_WITHOUT_TOKEN.has(path)) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  return fetch(`${import.meta.env.VITE_API_BASE_URL}${path}`, {
    ...init,
    headers,
  }).then((response) => {
    // ログインの失敗（/api/auth/login の 401）は、ログイン画面が自分で扱う
    if (response.status === 401 && path !== "/api/auth/login") {
      handleUnauthorized();
    }
    return response;
  });
}

// ログイン画面へ移る直前に呼ぶ処理。漫画作成画面が、保存していない作業を退避するのに使う（設計ルール A1）。
// 退避したら true を返し、ログイン画面の知らせを「続きから戻せる」にする
type UnauthorizedListener = () => boolean;
const unauthorizedListeners = new Set<UnauthorizedListener>();

export function onUnauthorized(listener: UnauthorizedListener): () => void {
  unauthorizedListeners.add(listener);
  return () => unauthorizedListeners.delete(listener);
}

// 設計ルール A3：保存した合言葉と利用者の情報を消し、知らせを残してログイン画面に戻す
function handleUnauthorized(): void {
  let draftKept = false;
  for (const listener of unauthorizedListeners) {
    draftKept = listener() || draftKept;
  }
  clearAuthToken();
  localStorage.removeItem("loginUser");
  sessionStorage.setItem(LOGIN_MESSAGE_KEY, draftKept ? "SESSION_EXPIRED_DRAFT_KEPT" : "SESSION_EXPIRED");
  goToLogin();
}

// ログイン画面で1回だけ読む（読んだら消す）
export function takeLoginMessage(): string | null {
  const code = sessionStorage.getItem(LOGIN_MESSAGE_KEY);
  sessionStorage.removeItem(LOGIN_MESSAGE_KEY);
  return code;
}

// 一覧は { items: [...] } の形で返る（設計ルール H6）。
// 本番に出る順番がずれても動くよう、前の形（配列そのもの）も受け付ける
export function itemsOf<T>(data: unknown): T[] {
  if (Array.isArray(data)) {
    return data as T[];
  }
  if (data && typeof data === "object" && Array.isArray((data as { items?: unknown }).items)) {
    return (data as { items: T[] }).items;
  }
  return [];
}
