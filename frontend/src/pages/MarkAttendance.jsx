import { useEffect, useState } from "react";
import api from "../api/axios";
import CourseDepartmentSelect from "../components/CourseDepartmentSelect";
import { getSafeApiError } from "../api/errorMessages";

// This page loads students for one assigned department and saves their attendance.
export default function MarkAttendance() {
  const today = new Date();
  const localToday = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  const [date, setDate] = useState(localToday);
  const [courseId, setCourseId] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [subjectList, setSubjectList] = useState([]);
  const [subjectId, setSubjectId] = useState("");
  const [studentList, setStudentList] = useState([]);
  const [attendanceStatus, setAttendanceStatus] = useState({});
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [hasSavedAttendance, setHasSavedAttendance] = useState(false);

  useEffect(() => {
    setSubjectId("");
    setSubjectList([]);
    if (!departmentId) return;

    api.get(`subjects/?department=${departmentId}`)
      .then((response) => {
        const mySubjects = response.data.filter((subject) => subject.is_mine);
        setSubjectList(mySubjects);
        if (mySubjects.length) setSubjectId(String(mySubjects[0].id));
      })
      .catch((requestError) => setError(getSafeApiError(requestError, "Unable to load subjects. Please try again later.")));
  }, [departmentId]);

  useEffect(() => {
    if (!departmentId || !subjectId) {
      setStudentList([]);
      setAttendanceStatus({});
      setHasSavedAttendance(false);
      return;
    }

    setLoading(true);
    setError("");
    setHasSavedAttendance(false);
    setMessage("");
    const studentRequest = api.get(`students/?department=${departmentId}`);
    const attendanceRequest = api.get(
      `attendance/?date=${date}&department=${departmentId}&subject=${subjectId}`,
    );

    Promise.all([studentRequest, attendanceRequest])
      .then(([studentResponse, attendanceResponse]) => {
        setStudentList(studentResponse.data);
        setHasSavedAttendance(attendanceResponse.data.length > 0);
        const statusByStudent = {};
        studentResponse.data.forEach((student) => {
          statusByStudent[student.id] = "Present";
        });
        attendanceResponse.data.forEach((record) => {
          statusByStudent[record.student] = record.status;
        });
        setAttendanceStatus(statusByStudent);
      })
      .catch((requestError) => setError(getSafeApiError(requestError, "Unable to load attendance. Please check your department access and try again.")))
      .finally(() => setLoading(false));
  }, [departmentId, subjectId, date]);

  const handleCourseChange = (value) => {
    setCourseId(value);
    setDepartmentId("");
  };

  const setAllStatuses = (value) => {
    const newStatuses = {};
    studentList.forEach((student) => {
      newStatuses[student.id] = value;
    });
    setAttendanceStatus(newStatuses);
  };

  const handleSave = async () => {
    setError("");
    setMessage("");
    const records = studentList.map((student) => ({
      student: student.id,
      status: attendanceStatus[student.id],
    }));

    try {
      const response = await api.post("attendance/bulk/", { date, subject: subjectId, records });
      setMessage(response.data.message);
      setHasSavedAttendance(true);
    } catch (requestError) {
      setError(getSafeApiError(requestError, "Unable to save attendance. Please review the selections and try again."));
    }
  };

  const presentCount = studentList.filter(
    (student) => attendanceStatus[student.id] === "Present",
  ).length;

  return (
    <>
      <div className="mb-4">
        <p className="text-primary fw-semibold mb-1">ATTENDANCE</p>
        <h1 className="h3">Mark attendance</h1>
      </div>

      <CourseDepartmentSelect
        courseId={courseId}
        departmentId={departmentId}
        onCourseChange={handleCourseChange}
        onDepartmentChange={setDepartmentId}
      />

      <div className="row g-3 mb-3">
        <div className="col-md-5">
          <label className="form-label" htmlFor="attendance-subject">Subject</label>
          <select
            id="attendance-subject"
            className="form-select"
            value={subjectId}
            disabled={!departmentId}
            onChange={(event) => setSubjectId(event.target.value)}
          >
            <option value="">Choose subject</option>
            {subjectList.map((subject) => (
              <option key={subject.id} value={subject.id}>{subject.name}</option>
            ))}
          </select>
          {departmentId && !subjectList.length && (
            <small className="text-secondary">Choose an available subject in My Subjects first.</small>
          )}
        </div>
      </div>

      <div className="row g-3 align-items-end mb-3">
        <div className="col-md-4">
          <label className="form-label">Date</label>
          <input
            className="form-control"
            type="date"
            max={localToday}
            value={date}
            onChange={(event) => setDate(event.target.value)}
          />
        </div>
        {subjectId && (
          <div className="col-md-8 text-md-end">
            <span className="me-3">Present: <strong>{presentCount} / {studentList.length}</strong></span>
            <button className="btn btn-sm btn-outline-success me-2" onClick={() => setAllStatuses("Present")}>
              All Present
            </button>
            <button className="btn btn-sm btn-outline-danger" onClick={() => setAllStatuses("Absent")}>
              All Absent
            </button>
          </div>
        )}
      </div>

      {error && <div className="alert alert-danger">{error}</div>}
      {message && <div className="alert alert-success">{message}</div>}
      {hasSavedAttendance && (
        <div className="alert alert-info">Attendance already marked for this date, you are updating it.</div>
      )}
      {loading && <p>Loading students...</p>}

      {departmentId && !loading && (
        <div className="card border-0 shadow-sm">
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead><tr><th>Roll no</th><th>Name</th><th>Attendance</th></tr></thead>
              <tbody>
                {studentList.map((student) => (
                  <tr key={student.id}>
                    <td>{student.roll_no}</td>
                    <td>{student.name}</td>
                    <td>
                      <button
                        className={`btn btn-sm me-2 ${attendanceStatus[student.id] === "Present" ? "btn-success" : "btn-outline-success"}`}
                        onClick={() => setAttendanceStatus({ ...attendanceStatus, [student.id]: "Present" })}
                      >Present</button>
                      <button
                        className={`btn btn-sm ${attendanceStatus[student.id] === "Absent" ? "btn-danger" : "btn-outline-danger"}`}
                        onClick={() => setAttendanceStatus({ ...attendanceStatus, [student.id]: "Absent" })}
                      >Absent</button>
                    </td>
                  </tr>
                ))}
                {!studentList.length && (
                  <tr><td colSpan="3" className="text-center py-4 text-secondary">No students in this department yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <button
        className="btn btn-primary mt-3"
        onClick={handleSave}
        disabled={!departmentId || !studentList.length || loading}
      >Save attendance</button>
    </>
  );
}
