import { useEffect, useState } from "react";
import api from "../api/axios";
import { getSafeApiError } from "../api/errorMessages";

// This shared selector loads departments after the user chooses a course.
export default function CourseDepartmentSelect({ courseId, departmentId, onCourseChange, onDepartmentChange }) {
  const [courses, setCourses] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    setError("");
    api.get("courses/")
      .then((response) => { setCourses(response.data); setError(""); })
      .catch((requestError) => setError(getSafeApiError(requestError, "Unable to load courses. Please try again later.")));
  }, []);

  useEffect(() => {
    setError("");
    if (!courseId) {
      setDepartments([]);
      return;
    }

    api.get(`departments/?course=${courseId}`)
      .then((response) => { setDepartments(response.data); setError(""); })
      .catch((requestError) => setError(getSafeApiError(requestError, "Unable to load departments. Please try again later.")));
  }, [courseId]);

  return (
    <div className="row g-3 mb-3">
      <div className="col-md-4">
        <label className="form-label">Course</label>
        <select
          className="form-select"
          value={courseId}
          onChange={(event) => onCourseChange(event.target.value)}
        >
          <option value="">Choose course</option>
          {courses.map((course) => (
            <option key={course.id} value={course.id}>{course.name}</option>
          ))}
        </select>
        {!courses.length && <small className="text-secondary">No courses are available.</small>}
      </div>

      <div className="col-md-5">
        <label className="form-label">Department</label>
        <select
          className="form-select"
          value={departmentId}
          disabled={!courseId}
          onChange={(event) => onDepartmentChange(event.target.value)}
        >
          <option value="">Choose department</option>
          {departments.map((department) => (
            <option key={department.id} value={department.id}>{department.name}</option>
          ))}
        </select>
        {courseId && !departments.length && (
          <small className="text-secondary">No departments are available for this course.</small>
        )}
      </div>

      {error && <div className="col-12"><div className="alert alert-danger py-2">{error}</div></div>}
    </div>
  );
}
