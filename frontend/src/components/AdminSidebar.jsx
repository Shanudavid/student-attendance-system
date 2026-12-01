import { useContext } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";

// This sidebar gives admin pages the same navigation layout as the teacher dashboard.
export default function AdminSidebar() {
  const auth = useContext(AuthContext);
  const navigate = useNavigate();
  const linkClass = ({ isActive }) => `nav-link text-white ${isActive ? "active fw-semibold bg-primary rounded" : ""}`;

  const handleLogout = () => {
    auth.signOut();
    navigate("/login");
  };

  return (
    <aside className="col-lg-2 bg-dark text-white p-3 admin-sidebar">
      <h1 className="h5 mb-1">Attendance</h1>
      <p className="small text-white-50 mb-4">{auth.name || auth.username}</p>
      <nav className="nav flex-column flex-sm-row flex-lg-column gap-1">
        <NavLink className={linkClass} to="/">Dashboard</NavLink>
        <NavLink className={linkClass} to="/courses">Courses &amp; Departments</NavLink>
        <NavLink className={linkClass} to="/professors">Professors</NavLink>
        <NavLink className={linkClass} to="/students">Students</NavLink>
        <button className="nav-link text-white text-start" onClick={handleLogout}>Logout</button>
      </nav>
    </aside>
  );
}
