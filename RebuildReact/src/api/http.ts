// API の関数（src/api/*.ts）の共通部分（設計ルール P1）。
// 失敗したら、サーバーが返すエラーの種類（code）を持った ApiError を投げる。画面は code を辞書で文章にする（P5）

import { isGuestMode } from "../guest/guestMode";
import { guestFetch } from "../guest/guestServer";
import { apiFetch, itemsOf } from "../utils/api";

export class ApiError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(code: string, status: number) {
    super(code);
    this.code = code;
    this.status = status;
  }
}

// サーバーの返事から code を取り出す。CloudFront などの HTML の返事のときは fallback にする
export async function errorCodeOf(response: Response, fallback = "REQUEST_FAILED"): Promise<string> {
  try {
    const body = await response.json();
    if (body && typeof body.code === "string") {
      return body.code;
    }
  } catch {
    // JSON ではない返事
  }
  return fallback;
}

async function send(path: string, init?: RequestInit): Promise<Response> {
  let response: Response;
  try {
    // お試し中は、サーバーではなくブラウザの中のお試し用データに聞く（画面ごとには分けない）
    response = await (isGuestMode() ? guestFetch(path, init) : apiFetch(path, init));
  } catch {
    throw new ApiError("NETWORK_ERROR", 0);
  }
  if (!response.ok) {
    throw new ApiError(await errorCodeOf(response), response.status);
  }
  return response;
}

export async function getJson<T>(path: string): Promise<T> {
  return (await send(path)).json();
}

export async function getItems<T>(path: string): Promise<T[]> {
  return itemsOf<T>(await (await send(path)).json());
}

export async function sendJson<T>(method: "POST" | "PUT", path: string, body?: unknown): Promise<T> {
  const response = await send(path, {
    method,
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return response.json();
}

export async function sendForm<T>(path: string, form: FormData): Promise<T> {
  return (await send(path, { method: "POST", body: form })).json();
}

export async function sendDelete(path: string): Promise<void> {
  await send(path, { method: "DELETE" });
}
