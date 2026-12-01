import { useContext } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";

// This navbar shows pages that match the signed-in user's role.
export default function Navbar() {
  const auth = useContext(AuthContext);
  const navigate = useNavigate();
  const linkClass = ({ isActive }) => {
    return `nav-link ${isActive ? "active fw-semibold" : ""}`;
  };

  const handleLogout = () => {
    auth.signOut();
    navigate("/login");
  };

  return (
    <nav className="navbar navbar-expand-lg navbar-dark bg-primary">
      <div className="container">
        <NavLink className="navbar-brand" to="/">Campus Attendance</NavLink>
        <div className="navbar-nav me-auto">
          <NavLink className={linkClass} to="/">Dashboard</NavLink>
          {auth.role === "admin" && <NavLink className={linkClass} to="/courses">Courses &amp; Departments</NavLink>}
          {auth.role === "admin" && <NavLink className={linkClass} to="/professors">Professors</NavLink>}
          {auth.role === "admin" && <NavLink className={linkClass} to="/students">Students</NavLink>}
          {auth.role === "professor" && <NavLink className={linkClass} to="/students">Students</NavLink>}
          {auth.role === "professor" && <NavLink className={linkClass} to="/attendance">Mark Attendance</NavLink>}
          {auth.role === "professor" && <NavLink className={linkClass} to="/report">Report</NavLink>}
        </div>
        <div className="d-flex align-items-center gap-3 text-white">
          <span>{auth.username}</span>
          <span className="badge bg-light text-primary text-capitalize">{auth.role}</span>
          <button className="btn btn-sm btn-outline-light" onClick={handleLogout}>Logout</button>
        </div>
      </div>
    </nav>
  );
}
