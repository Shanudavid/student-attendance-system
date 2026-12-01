import { useEffect, useState } from "react";
import api from "../api/axios";
import CourseDepartmentSelect from "../components/CourseDepartmentSelect";
import { getSafeApiError } from "../api/errorMessages";

// This page lets professors claim or release subjects in assigned departments.
export default function MySubjects() {
  const [courseId, setCourseId] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [subjectList, setSubjectList] = useState([]);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!departmentId) {
      setSubjectList([]);
      return;
    }
    setLoading(true);
    setError("");
    api.get(`subjects/?department=${departmentId}`)
      .then((response) => setSubjectList(response.data))
      .catch((requestError) => setError(getSafeApiError(requestError, "Unable to load subjects. Please try again later.")))
      .finally(() => setLoading(false));
  }, [departmentId]);

  const handleCourseChange = (value) => {
    setCourseId(value);
    setDepartmentId("");
  };

  const handleChoose = async (subject) => {
    setError("");
    setMessage("");
    try {
      await api.post(`subjects/${subject.id}/choose/`);
      setMessage(`${subject.name} is now assigned to you.`);
      loadSubjects();
    } catch (requestError) {
      setError(getSafeApiError(requestError, "Unable to choose this subject. It may no longer be available."));
      loadSubjects();
    }
  };

  const handleRelease = async (subject) => {
    setError("");
    setMessage("");
    try {
      await api.post(`subjects/${subject.id}/release/`);
      setMessage(`${subject.name} was released.`);
      loadSubjects();
    } catch (requestError) {
      setError(getSafeApiError(requestError, "Unable to release this subject. Please try again later."));
    }
  };

  const loadSubjects = () => {
    if (!departmentId) return;
    setLoading(true);
    api.get(`subjects/?department=${departmentId}`)
      .then((response) => setSubjectList(response.data))
      .catch((requestError) => setError(getSafeApiError(requestError, "Unable to load subjects. Please try again later.")))
      .finally(() => setLoading(false));
  };

  return (
    <>
      <div className="mb-4">
        <p className="text-primary fw-semibold mb-1">TEACHING</p>
        <h1 className="h3">My Subjects</h1>
        <p className="text-secondary">Choose a free subject from one of your assigned departments.</p>
      </div>
      <CourseDepartmentSelect
        courseId={courseId}
        departmentId={departmentId}
        onCourseChange={handleCourseChange}
        onDepartmentChange={setDepartmentId}
      />
      {error && <div className="alert alert-danger">{error}</div>}
      {message && <div className="alert alert-success">{message}</div>}
      {loading && <p>Loading subjects...</p>}

      {departmentId && !loading && (
        <div className="card border-0 shadow-sm">
          <ul className="list-group list-group-flush">
            {subjectList.map((subject) => (
              <li className="list-group-item d-flex justify-content-between align-items-center" key={subject.id}>
                <span>{subject.name}</span>
                {subject.is_mine ? (
                  <div className="d-flex align-items-center gap-2">
                    <span className="badge text-bg-success">Mine</span>
                    <button className="btn btn-sm btn-outline-secondary" onClick={() => handleRelease(subject)}>Release</button>
                  </div>
                ) : subject.professor_name ? (
                  <span className="badge text-bg-secondary">Taken by {subject.professor_name}</span>
                ) : (
                  <button className="btn btn-sm btn-primary" onClick={() => handleChoose(subject)}>Choose</button>
                )}
              </li>
            ))}
            {!subjectList.length && (
              <li className="list-group-item text-secondary">No subjects are available in this department yet.</li>
            )}
          </ul>
        </div>
      )}
    </>
  );
}
