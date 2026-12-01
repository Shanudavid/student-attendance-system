import { useContext, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";
import { getSafeApiError } from "../api/errorMessages";
import { AuthContext } from "../context/AuthContext";
import { LOW_ATTENDANCE_PERCENT } from "../constants";

// This page shows the admin totals or the signed-in professor's subject totals.
export default function Dashboard() {
  const [dashboard, setDashboard] = useState(null);
  const [error, setError] = useState("");
  const auth = useContext(AuthContext);

  useEffect(() => {
    api.get("dashboard/")
      .then((response) => setDashboard(response.data))
      .catch((requestError) => setError(getSafeApiError(requestError, "Unable to load the dashboard. Please try again later.")));
  }, []);

  if (error) return <div className="alert alert-danger">{error}</div>;
  if (!dashboard) return <p>Loading dashboard...</p>;
  if (auth.role === "admin") return <AdminDashboard dashboard={dashboard} />;
  if (dashboard.my_subjects === 0) {
    return (
      <div>
        <h1 className="h3 mb-3">Welcome, {auth.name || auth.username}</h1>
        <p>You have not chosen any subject yet. Go to <Link to="/subjects">My Subjects</Link> to choose one.</p>
      </div>
    );
  }

  const professorCards = [
    ["Total Students", dashboard.total_students],
    ["Present Today", dashboard.today_present],
    ["Absent Today", dashboard.today_absent],
    ["Today's Attendance", `${dashboard.today_percentage}%`],
    ["Total Courses", dashboard.total_courses],
    ["Total Departments", dashboard.total_departments],
    [`Students Below ${LOW_ATTENDANCE_PERCENT}%`, dashboard.below_threshold],
    ["My Subjects", dashboard.my_subjects],
  ];

  return (
    <>
      <h1 className="h3 mb-4">Welcome, {auth.name || auth.username}</h1>
      <div className="row g-3 mb-4">
        {professorCards.map(([label, value]) => (
          <div className="col-6 col-lg-3" key={label}>
            <div className="card border-0 shadow-sm h-100">
              <div className="card-body">
                <div className="text-secondary small">{label}</div>
                <div className="fs-3 fw-semibold">{value}</div>
              </div>
            </div>
          </div>
        ))}
      </div>
      <SubjectTable rows={dashboard.subject_rows} adminView={false} />
    </>
  );
}

// This component shows the admin's course, department, professor and subject totals.
function AdminDashboard({ dashboard }) {
  const adminCards = [
    ["Total Courses", dashboard.total_courses],
    ["Total Departments", dashboard.total_departments],
    ["Total Professors", dashboard.total_professors],
    ["Total Subjects", dashboard.total_subjects],
  ];

  return (
    <>
      <h1 className="h3 mb-4">Admin Dashboard</h1>
      <div className="row g-3 mb-4">
        {adminCards.map(([label, value]) => (
          <div className="col-6 col-lg-3" key={label}>
            <div className="card border-0 shadow-sm">
              <div className="card-body">
                <div className="text-secondary small">{label}</div>
                <div className="fs-3 fw-semibold">{value}</div>
              </div>
            </div>
          </div>
        ))}
      </div>
      <SubjectTable rows={dashboard.subject_rows} adminView />
    </>
  );
}

// This table shows the professor's subject totals or the admin's subject owners.
function SubjectTable({ rows, adminView }) {
  return (
    <div className="card border-0 shadow-sm">
      <div className="card-body">
        <h2 className="h5">{adminView ? "Subjects" : "Today's attendance by subject"}</h2>
        <div className="table-responsive">
          <table className="table align-middle">
            <thead>
              {adminView ? (
                <tr><th>Course</th><th>Department</th><th>Subject</th><th>Professor</th></tr>
              ) : (
                <tr><th>Course</th><th>Department</th><th>Subject</th><th>Students</th><th>Present Today</th><th>Absent Today</th></tr>
              )}
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id}>
                  <td>{row.course}</td>
                  <td>{row.department}</td>
                  <td>{row.subject}</td>
                  {adminView ? (
                    <td>{row.professor}</td>
                  ) : (
                    <>
                      <td>{row.students}</td>
                      <td>{row.present}</td>
                      <td>{row.absent}</td>
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
