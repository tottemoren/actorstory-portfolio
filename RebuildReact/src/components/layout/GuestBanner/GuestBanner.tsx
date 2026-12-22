import "./GuestBanner.css";

import { useNavigate } from "react-router-dom";

import { messageFor } from "../../../utils/messages";

// お試し中（src/guest）に、全画面の一番上に出す知らせ。登録への入口も置く
function GuestBanner() {
  const navigate = useNavigate();

  return (
    <div className="guest-banner" role="note">
      <span>{messageFor("GUEST_BANNER")}</span>
      <button type="button" className="guest-banner-register" onClick={() => navigate("/register")}>
        {messageFor("GUEST_REGISTER")}
      </button>
    </div>
  );
}

export default GuestBanner;
