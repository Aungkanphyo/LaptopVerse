import { useEffect, useRef } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { useRefreshTokenMutation } from "../../features/auth/authApiSlice";
import { useAppDispatch } from "../../hooks/redux.hooks";
import { setCredentials } from "../../features/auth/authSlice";
import { toast } from "sonner";

const OAuthHandler = () => {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const dispatch = useAppDispatch();
    const [triggerRefresh] = useRefreshTokenMutation();
    const hasHandledRef = useRef(false);

    useEffect(() => {
        const authStatus = searchParams.get("auth");

        if (authStatus === "success" && !hasHandledRef.current) {
            hasHandledRef.current = true;

            triggerRefresh()
                .unwrap()
                .then((res) => {
                    if (res?.user && res?.accessToken) {
                        dispatch(setCredentials({ user: res.user, accessToken: res.accessToken }));
                        toast.success("Successfully logged in with Google!");
                    } else {
                        toast.error("Google authentication failed.");
                    }
                })
                .catch(() => toast.error("Google authentication failed."))
                .finally(() => {
                    navigate("/", { replace: true });
                    hasHandledRef.current = false;
                });
        }
    }, [searchParams, triggerRefresh, dispatch, navigate]);

    return null;
};

export default OAuthHandler;