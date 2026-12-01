import { useContext } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";

// This sidebar shows teacher pages and the signed-in teacher's name.
export default function TeacherSidebar() {
  const auth = useContext(AuthContext);
  const navigate = useNavigate();
  const linkClass = ({ isActive }) => `nav-link text-white ${isActive ? "active fw-semibold bg-primary rounded" : ""}`;

  const handleLogout = () => {
    auth.signOut();
    navigate("/login");
  };

  return (
    <aside className="col-lg-2 bg-dark text-white p-3">
      <h1 className="h5 mb-1">Attendance</h1>
      <p className="small text-white-50 mb-4">{auth.name || auth.username}</p>
      <nav className="nav flex-column flex-sm-row flex-lg-column gap-1">
        <NavLink className={linkClass} to="/">Dashboard</NavLink>
        <NavLink className={linkClass} to="/subjects">My Subjects</NavLink>
        <NavLink className={linkClass} to="/students">Students</NavLink>
        <NavLink className={linkClass} to="/attendance">Mark Attendance</NavLink>
        <NavLink className={linkClass} to="/history">Attendance History</NavLink>
        <NavLink className={linkClass} to="/report">Report</NavLink>
        <NavLink className={linkClass} to="/profile">Profile</NavLink>
        <button className="nav-link text-white text-start" onClick={handleLogout}>Logout</button>
      </nav>
    </aside>
  );
}
