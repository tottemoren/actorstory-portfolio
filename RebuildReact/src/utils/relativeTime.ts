import { formatDate } from "./formatDate";
import { messageFor } from "./messages";

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
// これ以上前は「◯日前」ではなく日付で出す（何日前かを数えるより、日付の方が分かりやすいため）
const DAYS_BEFORE_DATE = 7;

// 「たった今」「5分前」「3時間前」「2日前」、それより前は「2026/11/13」の形にする。
// 端末の時計がずれて未来の時刻になったときも「たった今」にする
export function relativeTime(iso: string, now: Date = new Date()): string {
  const diff = now.getTime() - new Date(iso).getTime();
  // 読めない日時は出さない（「NaN/NaN/NaN」にしないため）
  if (Number.isNaN(diff)) return "";
  if (diff < MINUTE) return messageFor("TIME_JUST_NOW");
  if (diff < HOUR) return messageFor("TIME_MINUTES_AGO", { count: Math.floor(diff / MINUTE) });
  if (diff < DAY) return messageFor("TIME_HOURS_AGO", { count: Math.floor(diff / HOUR) });
  if (diff < DAYS_BEFORE_DATE * DAY) return messageFor("TIME_DAYS_AGO", { count: Math.floor(diff / DAY) });
  return formatDate(iso);
}
