import { useEffect, useState } from "react";
import api from "../api/axios";
import { getSafeApiError } from "../api/errorMessages";

// This page shows the signed-in teacher's attendance totals for a chosen date.
export default function AttendanceHistory() {
  const currentDate = new Date();
  const localToday = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, "0")}-${String(currentDate.getDate()).padStart(2, "0")}`;
  const [date, setDate] = useState(localToday);
  const [historyRows, setHistoryRows] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setLoading(true);
    setError("");
    api.get(`attendance/history/?date=${date}`)
      .then((response) => setHistoryRows(response.data))
      .catch((requestError) => setError(getSafeApiError(requestError, "Unable to load attendance history. Please try again later.")))
      .finally(() => setLoading(false));
  }, [date]);

  return (
    <>
      <div className="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4">
        <div>
          <p className="text-primary fw-semibold mb-1">RECORDS</p>
          <h1 className="h3 mb-0">Attendance History</h1>
        </div>
        <div>
          <label className="form-label" htmlFor="history-date">Choose date</label>
          <input
            id="history-date"
            className="form-control"
            type="date"
            max={localToday}
            value={date}
            onChange={(event) => setDate(event.target.value)}
          />
        </div>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}
      {loading && <p>Loading attendance history...</p>}

      <div className="card border-0 shadow-sm">
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead>
              <tr>
                <th>Date</th><th>Department</th><th>Subject</th>
                <th>Total Students</th><th>Present Students</th><th>Absent Students</th>
              </tr>
            </thead>
            <tbody>
              {historyRows.map((row, index) => (
                <tr key={`${row.department}-${row.subject}-${index}`}>
                  <td>{row.date}</td>
                  <td>{row.department}</td>
                  <td>{row.subject}</td>
                  <td>{row.total_students}</td>
                  <td>{row.present_students}</td>
                  <td>{row.absent_students}</td>
                </tr>
              ))}
              {!loading && !historyRows.length && (
                <tr><td colSpan="6" className="text-center text-secondary py-4">No attendance was recorded on this date.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
