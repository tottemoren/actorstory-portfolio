import { Navigate, Outlet } from "react-router-dom";

import { isGuestMode } from "../../guest/guestMode";


function ProtectedRoute() {

    const loginUser =
        localStorage.getItem(
            "loginUser"
        );

    // お試し中（src/guest）は、ログインしていなくても通す
    if (!loginUser && !isGuestMode()) {

        return (
            <Navigate to="/" />
        );
    }

    return (
        <Outlet />
    );
}

export default ProtectedRoute;