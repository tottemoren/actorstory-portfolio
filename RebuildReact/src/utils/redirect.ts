// ログイン画面へ移る。テストで差し替えられるよう、1つの関数に分けておく
export function goToLogin(): void {
  window.location.assign("/");
}
