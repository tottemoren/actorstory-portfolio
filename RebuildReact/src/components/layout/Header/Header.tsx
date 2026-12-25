import "./Header.css"

import { useNavigate } from "react-router-dom";
import { useRef, useState } from "react";

import useLoginUser from "../../../hooks/useLoginUser";
import { endGuestMode, isGuestMode } from "../../../guest/guestMode";
import type { User } from "../../../types/User";
import { highlightExactMatches } from "../../../utils/searchHighlight";
import { apiFetch, clearAuthToken } from "../../../utils/api";
import { ACCEPTED_IMAGE_TYPES, imageFileProblem, uploadErrorCode } from "../../../utils/imageUpload";
import { messageFor } from "../../../utils/messages";
import { isComposing } from "../../../utils/isComposing";
import { LEFT_MENU_ID } from "../LeftMenu/leftMenuConfig";
import { RIGHT_PANEL_ID } from "../RightMenu/rightPanelConfig";
import AppLogo from "../AppLogo/AppLogo";

type HeaderProps = {
  centerContent?: React.ReactNode
  secondaryRow?: React.ReactNode
  isMenuOpen: boolean
  onToggleMenu: () => void
  // 右の枠のある画面だけが渡す。渡さない画面では、ヘッダーの右端の開け閉めのボタンを出さない
  isRightPanelOpen?: boolean
  onToggleRightPanel?: () => void
}

function Header({
  centerContent,
  secondaryRow,
  isMenuOpen,
  onToggleMenu,
  isRightPanelOpen = true,
  onToggleRightPanel,
}: HeaderProps) {

  const navigate = useNavigate();

  const [user, setUser] = useState<User>(useLoginUser());
  const [isUploading, setIsUploading] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // お試し中（src/guest）は、サーバーにしか無い操作（プロフィール画像の変更）を使えなくし、ログアウトは「お試しを終える」にする
  const isGuest = isGuestMode();

  const logout = () => {
    if (isGuest) {
      endGuestMode();
      navigate("/");
      return;
    }
    localStorage.removeItem("loginUser");
    clearAuthToken();
    alert(messageFor("HEADER_LOGGED_OUT"));
    navigate("/");
  };

  const handleSearch = () => {
    const matchCount = highlightExactMatches(searchQuery);

    if (!searchQuery.trim()) {
      return;
    }

    if (matchCount === 0) {
      alert(messageFor("HEADER_SEARCH_NO_MATCH"));
    } else {
      alert(messageFor("HEADER_SEARCH_MATCHES", { count: matchCount }));
    }
  };

  const handleSearchKeyDown = (
    event: React.KeyboardEvent<HTMLInputElement>
  ) => {
    if (event.key === "Enter" && !isComposing(event)) {
      handleSearch();
    }
  };

  const openProfileImagePicker = () => {
    fileInputRef.current?.click();
  };

  const handleProfileImageChange = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";

    if (!file || !user?.id) {
      return;
    }

    const problem = imageFileProblem(file);
    if (problem) {
      alert(messageFor(problem));
      return;
    }

    const formData = new FormData();
    formData.append("file", file);

    setIsUploading(true);

    try {
      const response = await apiFetch(
        "/api/users/me/profile-image",
        {
          method: "POST",
          body: formData,
        }
      );

      if (response.ok) {
        const updatedUser: User = await response.json();
        setUser(updatedUser);

        localStorage.setItem("loginUser", JSON.stringify(updatedUser));
      } else {
        alert(messageFor(await uploadErrorCode(response)));
      }
    } catch {
      alert(messageFor("UPLOAD_FAILED"));
    } finally {
      setIsUploading(false);
    }
  };

  const defaultCenterContent = (
    <>
      <input
        type="text"
        placeholder={messageFor("HEADER_SEARCH_PLACEHOLDER")}
        aria-label={messageFor("HEADER_SEARCH_PLACEHOLDER")}
        className="search-input"
        value={searchQuery}
        onChange={(e) => setSearchQuery(e.target.value)}
        onKeyDown={handleSearchKeyDown}
      />
      <button
        className="modern-button search-button"
        onClick={handleSearch}
        aria-label={messageFor("HEADER_SEARCH")}
      >
        <svg className="header-icon" viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="11" cy="11" r="6.5" />
          <path d="M16 16l4.5 4.5" />
        </svg>
      </button>
    </>
  );

  return (
    <div className="HomePagetop">

      <div className="LogomarkSpace">
        <button
          type="button"
          className="menu-toggle-button"
          aria-label={messageFor(isMenuOpen ? "HEADER_MENU_CLOSE" : "HEADER_MENU_OPEN")}
          title={messageFor(isMenuOpen ? "HEADER_MENU_CLOSE" : "HEADER_MENU_OPEN")}
          aria-expanded={isMenuOpen}
          aria-controls={LEFT_MENU_ID}
          onClick={onToggleMenu}
        >
          <svg className="header-icon" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 7h16M4 12h16M4 17h16" />
          </svg>
        </button>
        <button
          type="button"
          className="Logomark"
          aria-label={messageFor("HEADER_LOGO_RELOAD", { appName: messageFor("APP_NAME") })}
          onClick={() => window.location.reload()}
        >
          <AppLogo />
        </button>
      </div>

      <div className="header-center">

        <div className="header-center-main">
          {centerContent || defaultCenterContent}
        </div>

        {/* 画面設計上、検索バーの下にもう1段（次へボタンや表示切り替えボタンなど）が必要な画面だけが渡してくる */}
        {secondaryRow && (
          <div className="header-center-secondary">
            {secondaryRow}
          </div>
        )}

      </div>

      <div className="space">

        <button className="header-text-button" type="button">
          <svg className="header-icon" viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="12" r="3" />
            <path d="M12 3.5v2.2M12 18.3v2.2M3.5 12h2.2M18.3 12h2.2M6 6l1.6 1.6M16.4 16.4L18 18M6 18l1.6-1.6M16.4 7.6L18 6" />
          </svg>
          {messageFor("HEADER_SETTINGS")}
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept={ACCEPTED_IMAGE_TYPES}
          style={{ display: "none" }}
          onChange={handleProfileImageChange}
        />

        <button
          className="icon-button profile-button"
          onClick={openProfileImagePicker}
          disabled={isUploading || isGuest}
          title={messageFor(isGuest ? "GUEST_UNAVAILABLE" : "HEADER_PROFILE_IMAGE_CHANGE")}
        >
          {user?.profileImageUrl ? (
            <img
              className="profile-avatar"
              src={`${import.meta.env.VITE_API_BASE_URL}${user.profileImageUrl}`}
              alt={messageFor("HEADER_PROFILE_IMAGE")}
            />
          ) : (
            <span className="profile-initial">
              {user?.username?.charAt(0) ?? ""}
            </span>
          )}
        </button>

        <button className="logout-button" onClick={logout}>
          {messageFor(isGuest ? "GUEST_END" : "HEADER_LOGOUT")}
        </button>

        {onToggleRightPanel && (
          <button
            type="button"
            className="menu-toggle-button"
            aria-label={messageFor(isRightPanelOpen ? "HEADER_RIGHT_PANEL_CLOSE" : "HEADER_RIGHT_PANEL_OPEN")}
            title={messageFor(isRightPanelOpen ? "HEADER_RIGHT_PANEL_CLOSE" : "HEADER_RIGHT_PANEL_OPEN")}
            aria-expanded={isRightPanelOpen}
            // 閉じた右の枠は画面から外すので、開いているときだけ指す
            aria-controls={isRightPanelOpen ? RIGHT_PANEL_ID : undefined}
            onClick={onToggleRightPanel}
          >
            <svg className="header-icon" viewBox="0 0 24 24" aria-hidden="true">
              <rect x="3.5" y="4.5" width="17" height="15" rx="1.5" />
              <path d="M14.5 4.5v15" />
            </svg>
          </button>
        )}

      </div>

    </div>
  );
}

export default Header
