import "./LeftMenu.css"
import { useLocation, useNavigate } from "react-router-dom";
import { messageFor } from "../../../utils/messages";
import { LEFT_MENU_ID } from "./leftMenuConfig";

type MenuItem = {
  // 画面の文字の辞書（utils/messages.ts）の項目名
  labelKey: string;
  // 作るものの種類。種類ごとの色（theme.css の --color-kind-*）で文字を出す（ホームは種類が無いので指定しない）
  kind?: "manga" | "illustration" | "board" | "story" | "memo";
  path: string;
  // 漫画創作は「ストーリー選択 → 編集」の2画面あるため、どちらにいても現在地として表示する
  activePaths: string[];
  icon: React.ReactNode;
};

const menuItems: MenuItem[] = [
  {
    labelKey: "MENU_HOME",
    path: "/home",
    activePaths: ["/home"],
    icon: <path d="M4 10.5L12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1z" />,
  },
  {
    labelKey: "MENU_MANGA",
    kind: "manga",
    path: "/MangaListPage",
    activePaths: ["/MangaListPage", "/CreateMangaPage"],
    icon: (
      <>
        <rect x="4" y="3.5" width="16" height="17" rx="1.5" />
        <path d="M4 10.5h16M11 10.5l-2 10M13 3.5v7" />
      </>
    ),
  },
  {
    labelKey: "MENU_ILLUSTRATION",
    kind: "illustration",
    path: "/IllustrationPage",
    activePaths: ["/IllustrationPage"],
    icon: (
      <>
        <rect x="3.5" y="4.5" width="17" height="15" rx="1.5" />
        <circle cx="8.5" cy="9.5" r="1.5" />
        <path d="M20.5 15.5l-5-5-9 9" />
      </>
    ),
  },
  {
    labelKey: "MENU_BLANK_BOARD",
    kind: "board",
    path: "/BlankBoardPage",
    activePaths: ["/BlankBoardPage"],
    icon: (
      <>
        <rect x="3.5" y="4.5" width="17" height="15" rx="1.5" />
        <path d="M9 4.5v15M15 4.5v15" />
      </>
    ),
  },
  {
    labelKey: "MENU_STORY",
    kind: "story",
    path: "/StoryCreatePage",
    activePaths: ["/StoryCreatePage"],
    icon: (
      <>
        <path d="M12 6.5C10 5 7 4.5 4 5v13.5c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5V5c-3-.5-6 0-8 1.5z" />
        <path d="M12 6.5V20" />
      </>
    ),
  },
  {
    labelKey: "MENU_IDEA_NOTE",
    kind: "memo",
    path: "/MemoPage",
    activePaths: ["/MemoPage"],
    icon: (
      <>
        <path d="M5.5 3.5h9l4 4V20a.5.5 0 0 1-.5.5h-12a.5.5 0 0 1-.5-.5z" />
        <path d="M9 11h6.5M9 14.5h6.5M9 7.5h3" />
      </>
    ),
  },
];

type LeftMenuProps = {
  // "rail" は閉じたときの細い形（アイコンだけ。名前は読み上げとマウスを重ねたときの説明に残す）
  variant?: "full" | "rail";
};

function LeftMenu({ variant = "full" }: LeftMenuProps) {

  const navigate = useNavigate();
  const { pathname } = useLocation();

    return (

      <div id={LEFT_MENU_ID} className={"left-menu" + (variant === "rail" ? " is-rail" : "")}>

        <nav aria-label={messageFor("MENU_LABEL")}>

          {menuItems.map((item) => {
            const isActive = item.activePaths.includes(pathname);

            return (
              <button
                key={item.path}
                type="button"
                className={
                  "left-menu-item" +
                  (item.kind ? ` kind-${item.kind}` : "") +
                  (isActive ? " is-active" : "")
                }
                aria-current={isActive ? "page" : undefined}
                title={variant === "rail" ? messageFor(item.labelKey) : undefined}
                onClick={() => navigate(item.path)}
              >
                <svg className="left-menu-icon" viewBox="0 0 24 24" aria-hidden="true">
                  {item.icon}
                </svg>
                <span className="left-menu-label">{messageFor(item.labelKey)}</span>
              </button>
            );
          })}

        </nav>

      </div>

    );
}

export default LeftMenu;
