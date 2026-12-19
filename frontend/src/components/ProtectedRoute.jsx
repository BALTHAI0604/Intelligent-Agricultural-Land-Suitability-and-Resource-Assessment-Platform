import { Navigate, useLocation } from "react-router-dom";

import { useAuth } from "../context/AuthContext";
import { PageLoader } from "./Feedback";

export default function ProtectedRoute({ children }) {
  const { isAuthenticated, initializing } = useAuth();
  const location = useLocation();

  if (initializing) {
    return <PageLoader />;
  }
  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  return children;
}
