import { useEffect, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Navigate } from "react-router-dom";
import { getUser } from "@/store/slices/userSlice";

/**
 * AuthGuard — wraps any route that requires authentication.
 * Re-validates the session via /user/me on mount (persists login across refreshes),
 * then redirects unauthenticated users to /login.
 */
const AuthGuard = ({ children }) => {
  const { isAuthenticated, loading } = useSelector((state) => state.user);
  const dispatch = useDispatch();
  const checked = useRef(false);

  useEffect(() => {
    if (!checked.current) {
      checked.current = true;
      if (!isAuthenticated) {
        dispatch(getUser());
      }
    }
  }, [dispatch, isAuthenticated]);

  if (loading || !checked.current) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return children;
};

export default AuthGuard;
