import "./MainLayout.css";

import GuestBanner from "../GuestBanner/GuestBanner";
import Header from "../Header/Header";
import LeftMenu from "../LeftMenu/LeftMenu";
import Advertisement from "../RightMenu/Advertisement";
import useRememberedOpen from "../../../hooks/useRememberedOpen";
import { isGuestMode } from "../../../guest/guestMode";

type Props = {
  children: React.ReactNode;
  headerContent?: React.ReactNode;
  headerSecondaryContent?: React.ReactNode;
  showAdvertisement?: boolean;
  // true にすると、真ん中の列の中ではなく、ヘッダー・左のメニューごと画面全体をスクロールする（漫画作成画面だけが使う）。
  // 一番上の画面（ヘッダー・左のメニュー・本文）は見えている高さいっぱいになり、その下に belowContent を横幅いっぱいで出す
  scrollWholePage?: boolean;
  belowContent?: React.ReactNode;
};

function MainLayout({
  children,
  headerContent,
  headerSecondaryContent,
  showAdvertisement = true,
  scrollWholePage = false,
  belowContent,
}: Props) {

  const { isOpen: isMenuOpen, toggle: toggleMenu } = useRememberedOpen("leftMenuOpen");
  const { isOpen: isRightPanelOpen, toggle: toggleRightPanel } = useRememberedOpen("rightPanelOpen");

  // 右の枠が無い画面では、ヘッダーの開け閉めのボタンも出さない（onToggleRightPanel を渡さない）
  const firstScreen = (
    <>
      {isGuestMode() && <GuestBanner />}

      {/* TOP */}
      <Header
        centerContent={headerContent}
        secondaryRow={headerSecondaryContent}
        isMenuOpen={isMenuOpen}
        onToggleMenu={toggleMenu}
        isRightPanelOpen={isRightPanelOpen}
        onToggleRightPanel={showAdvertisement ? toggleRightPanel : undefined}
      />

      {/* MAIN */}
      <div className="container">

        {/* LEFT MENU（閉じたときは、アイコンだけ細く残す） */}
        <LeftMenu variant={isMenuOpen ? "full" : "rail"} />

        {/* CENTER */}
        <div className="main-contents">
            {children}
        </div>

        {/* RIGHT MENU（広告が不要な画面はshowAdvertisement={false}で非表示にできる。
            閉じたときは、細い形にできる物が無いので全部隠す） */}
        {showAdvertisement && isRightPanelOpen && <Advertisement/>}

      </div>
    </>
  );

  return (

    <div className={`app-wrapper${scrollWholePage ? " is-page-scroll" : ""}`}>
      <div className="app-canvas">

        <div className="home-page">

          {scrollWholePage ? (
            <>
              <div className="page-first-screen">
                {firstScreen}
              </div>
              {belowContent && <div className="page-below">{belowContent}</div>}
            </>
          ) : (
            firstScreen
          )}

        </div>

      </div>
    </div>

  );
}

export default MainLayout;