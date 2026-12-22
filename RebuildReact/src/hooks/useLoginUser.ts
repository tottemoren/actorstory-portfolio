import type { User } from "../types/User";
import { GUEST_USER, isGuestMode } from "../guest/guestMode";

function useLoginUser(): User {

    if (isGuestMode()) {
        return GUEST_USER;
    }

    const loginUser =
        JSON.parse(
            localStorage.getItem(
                "loginUser"
        ) || "{}"
        );
    return loginUser;

}

export default useLoginUser;