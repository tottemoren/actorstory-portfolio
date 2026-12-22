import "./LoginPage.css"

import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiFetch, clearAuthToken, setAuthToken, takeLoginMessage } from "../../utils/api";
import { messageFor } from "../../utils/messages";
import AppLogo from "../../components/layout/AppLogo/AppLogo";
import { endGuestMode, startGuestMode } from "../../guest/guestMode";

function LoginPage() {

  const [username, setUsername] = useState<string>("");

  const [password, setPassword] = useState<string>("");

  // 合言葉の期限切れなどで戻ってきたときの知らせ（最初の表示のときに1回だけ読む）
  const [notice] = useState<string | null>(() => {
    const code = takeLoginMessage();
    return code ? messageFor(code) : null;
  });

  // ログインに失敗したときの知らせ（画面の中に出す。設計ルール I6）
  const [error, setError] = useState<string | null>(null);

  const navigate = useNavigate();

  const login = async (): Promise<void> => {

    setError(null);

    const response = await apiFetch(
      `/api/auth/login`,
      {
        method: "POST",

        headers: {
          "Content-Type": "application/json"
        },

        body: JSON.stringify({
          username,
          password
        })
      }
    );

    if (response.ok) {

      // 合言葉（token）はユーザー情報と分けて保存する。
      // 合言葉を発行する前のバックエンドが返す場合は token が無いので、古い合言葉を残さないよう消しておく
      const { token, ...user } =
        await response.json();

      if (token) {
        setAuthToken(token);
      } else {
        clearAuthToken();
      }

      localStorage.setItem(
        "loginUser",
        JSON.stringify(user)
      );

      // お試しの途中でログインしたら、お試しを終える（以後はサーバーに保存する）
      endGuestMode();

      navigate("/home");

    } else {

      // 何度も失敗して止められているとき（429）は、待てばよいことを伝える（設計ルール A5）
      setError(messageFor(response.status === 429 ? "TOO_MANY_ATTEMPTS" : "LOGIN_FAILED"));
    }
  };

  // 登録せずに試す（src/guest）。サーバーを呼ばず、ブラウザの中の見本で全画面を触れる
  const tryWithoutAccount = (): void => {
    startGuestMode();
    navigate("/home");
  };

  return (
    <div className="login-page">

      <div className="login-card">

        <h1 className="login-logo">
          <AppLogo size="large" />
        </h1>

        {notice && (
          <p className="login-notice" role="status">{notice}</p>
        )}

        <input
          type="text"
          placeholder="ユーザー名"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
        />

        <input
          type="password"
          placeholder="パスワード"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        {error && (
          <p className="login-error" role="alert">{error}</p>
        )}

        <button 
          className="login-button"
          onClick={login}>
          ログイン
        </button>

        <div className="divider"></div>

        <p>アカウントをお持ちでない方</p>

        <button
          className="back-register-button"
          onClick={() => navigate("/register")}
        >
          新規登録
        </button>

        <div className="divider"></div>

        <p className="guest-hint">{messageFor("GUEST_START_HINT")}</p>

        <button
          type="button"
          className="guest-start-button"
          onClick={tryWithoutAccount}
        >
          {messageFor("GUEST_START")}
        </button>

      </div>

    </div>

  );
}

export default LoginPage;