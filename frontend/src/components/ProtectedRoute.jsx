import { Navigate } from "react-router-dom";
import { useContext } from "react";
import { AuthContext } from "../context/AuthContext";

// This component blocks signed-out users and pages for the wrong role.
export default function ProtectedRoute({ children, adminOnly = false, professorOnly = false }) {
  const auth = useContext(AuthContext);
  if (!auth.token) return <Navigate to="/login" replace />;
  if (adminOnly && auth.role !== "admin") return <Navigate to="/" replace />;
  if (professorOnly && auth.role !== "professor") return <Navigate to="/" replace />;
  return children;
}
