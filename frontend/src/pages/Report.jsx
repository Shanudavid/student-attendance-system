import { useEffect, useState } from "react";
import api from "../api/axios";
import CourseDepartmentSelect from "../components/CourseDepartmentSelect";
import { getSafeApiError } from "../api/errorMessages";
import { LOW_ATTENDANCE_PERCENT } from "../constants";

// This page shows attendance summaries with course, department, and date filters.
export default function Report() {
  const [courseId, setCourseId] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [subjectId, setSubjectId] = useState("");
  const [subjectList, setSubjectList] = useState([]);
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [reportRows, setReportRows] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setSubjectList([]);
    setSubjectId("");
    if (!departmentId) return;
    api.get(`subjects/?department=${departmentId}`)
      .then((response) => {
        setSubjectList(response.data.filter((subject) => subject.is_mine));
      })
      .catch((requestError) => setError(getSafeApiError(requestError, "Unable to load subjects. Please try again later.")));
  }, [departmentId]);

  useEffect(() => {
    setLoading(true);
    setError("");
    const params = new URLSearchParams();
    if (courseId) params.set("course", courseId);
    if (departmentId) params.set("department", departmentId);
    if (subjectId) params.set("subject", subjectId);
    if (fromDate) params.set("from", fromDate);
    if (toDate) params.set("to", toDate);

    api.get(`attendance/report/?${params}`)
      .then((response) => setReportRows(response.data))
      .catch((requestError) => setError(getSafeApiError(requestError, "Unable to load the report. Please try again later.")))
      .finally(() => setLoading(false));
  }, [courseId, departmentId, subjectId, fromDate, toDate]);

  const handleCourseChange = (value) => {
    setCourseId(value);
    setDepartmentId("");
    setSubjectId("");
  };

  const handleDepartmentChange = (value) => {
    setDepartmentId(value);
    setSubjectId("");
  };

  return (
    <>
      <div className="mb-4">
        <p className="text-primary fw-semibold mb-1">INSIGHTS</p>
        <h1 className="h3">Attendance report</h1>
      </div>

      <CourseDepartmentSelect
        courseId={courseId}
        departmentId={departmentId}
        onCourseChange={handleCourseChange}
        onDepartmentChange={handleDepartmentChange}
      />

      <div className="row g-3 mb-3">
        <div className="col-md-5">
          <label className="form-label" htmlFor="report-subject">Subject</label>
          <select
            id="report-subject"
            className="form-select"
            value={subjectId}
            disabled={!departmentId}
            onChange={(event) => setSubjectId(event.target.value)}
          >
            <option value="">All my subjects</option>
            {subjectList.map((subject) => (
              <option key={subject.id} value={subject.id}>{subject.name}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="row g-3 mb-4">
        <div className="col-md-4">
          <label className="form-label">From</label>
          <input className="form-control" type="date" value={fromDate} onChange={(event) => setFromDate(event.target.value)} />
        </div>
        <div className="col-md-4">
          <label className="form-label">To</label>
          <input className="form-control" type="date" value={toDate} onChange={(event) => setToDate(event.target.value)} />
        </div>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}
      {loading && <p>Loading report...</p>}

      <div className="card border-0 shadow-sm">
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead>
              <tr>
                <th>Roll no</th><th>Name</th><th>Course</th><th>Department</th>
                <th>Total</th><th>Present</th><th>Absent</th><th>%</th>
              </tr>
            </thead>
            <tbody>
              {reportRows.map((row) => (
                <tr key={row.id} className={row.total && row.percentage < LOW_ATTENDANCE_PERCENT ? "table-danger" : ""}>
                  <td>{row.roll_no}</td><td>{row.name}</td><td>{row.course}</td><td>{row.department}</td>
                  <td>{row.total}</td><td>{row.present}</td><td>{row.absent}</td><td>{row.percentage}%</td>
                </tr>
              ))}
              {!loading && !reportRows.length && (
                <tr><td colSpan="8" className="text-center text-secondary py-4">No matching students found.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      <div className="d-flex justify-content-between align-items-center mt-3">
        <small className="text-secondary">Red rows are below {LOW_ATTENDANCE_PERCENT}% attendance.</small>
        <button className="btn btn-outline-primary" onClick={() => downloadCsv(reportRows)}>Download CSV</button>
      </div>
    </>
  );
}

// This function creates a CSV download using browser features only.
function downloadCsv(reportRows) {
  const columns = ["roll_no", "name", "course", "department", "total", "present", "absent", "percentage"];
  const lines = [columns.join(",")];
  reportRows.forEach((row) => {
    const values = columns.map((column) => {
      const value = String(row[column] ?? "").replaceAll('"', '""');
      return `"${value}"`;
    });
    lines.push(values.join(","));
  });
  const file = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
  const fileUrl = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = fileUrl;
  link.download = "attendance-report.csv";
  link.click();
  URL.revokeObjectURL(fileUrl);
}
