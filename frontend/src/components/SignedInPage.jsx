import Navbar from "./Navbar";
import ProtectedRoute from "./ProtectedRoute";
import TeacherSidebar from "./TeacherSidebar";
import AdminSidebar from "./AdminSidebar";
import { useContext } from "react";
import { AuthContext } from "../context/AuthContext";

// This shared page wrapper protects a route and adds the navbar and page spacing.
export default function SignedInPage({ children, adminOnly = false, professorOnly = false }) {
  const auth = useContext(AuthContext);
  return (
    <ProtectedRoute adminOnly={adminOnly} professorOnly={professorOnly}>
      {auth.role === "professor" ? (
        <div className="container-fluid">
          <div className="row min-vh-100">
            <TeacherSidebar />
            <main className="col-lg-10 p-4">{children}</main>
          </div>
        </div>
      ) : auth.role === "admin" ? (
        <div className="container-fluid admin-shell">
          <div className="row min-vh-100">
            <AdminSidebar />
            <main className="col-lg-10 p-4 admin-content">{children}</main>
          </div>
        </div>
      ) : (
        <>
          <Navbar />
          <main className="container py-4">{children}</main>
        </>
      )}
    </ProtectedRoute>
  );
}
