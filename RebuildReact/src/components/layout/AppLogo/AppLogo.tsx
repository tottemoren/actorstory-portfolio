import "./AppLogo.css"

import { messageFor } from "../../../utils/messages";

type AppLogoProps = {
  size?: "header" | "large";
};

// ヘッダーとログイン・登録画面で同じロゴ（印＋アプリ名の文字）を出す
function AppLogo({ size = "header" }: AppLogoProps) {
  return (
    <span className={`AppLogo AppLogo--${size}`}>
      <svg className="AppLogo-mark" viewBox="0 0 26 26" aria-hidden="true">
        <rect width="26" height="26" rx="7" />
        <path d="M7 7h12v8H7z M7 17h5v2H7z M14 17h5v2h-5z" />
      </svg>
      <span className="AppLogo-word">{messageFor("APP_NAME")}</span>
    </span>
  );
}

export default AppLogo;
