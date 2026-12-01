import { useEffect, useState } from "react";
import api from "../api/axios";
import { getSafeApiError } from "../api/errorMessages";

// This admin page creates and deletes courses and their departments.
export default function CourseDepartments() {
  const [courseList, setCourseList] = useState([]);
  const [departmentList, setDepartmentList] = useState([]);
  const [subjectList, setSubjectList] = useState([]);
  const [courseName, setCourseName] = useState("");
  const [departmentName, setDepartmentName] = useState("");
  const [selectedCourse, setSelectedCourse] = useState("");
  const [selectedDepartment, setSelectedDepartment] = useState("");
  const [subjectName, setSubjectName] = useState("");
  const [error, setError] = useState("");
  const [nameErrors, setNameErrors] = useState({});

  const validateCatalogName = (field, value) => {
    const validationError = value.trim() ? "" : "Name is required.";
    setNameErrors((current) => ({ ...current, [field]: validationError }));
    return validationError;
  };

  const loadData = async () => {
    try {
      const courses = await api.get("courses/");
      const departments = await api.get("departments/");
      const subjects = await api.get("subjects/");
      setCourseList(courses.data);
      setDepartmentList(departments.data);
      setSubjectList(subjects.data);
    } catch (requestError) {
      setError(getSafeApiError(requestError, "Unable to load courses and departments. Please try again later."));
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const addCourse = async (event) => {
    event.preventDefault();
    setError("");
    const normalizedName = courseName.trim();
    if (validateCatalogName("course", normalizedName)) return;
    try {
      await api.post("courses/", { name: normalizedName });
      setCourseName("");
      loadData();
    } catch (requestError) {
      setError(getSafeApiError(requestError, "Unable to add the course. Please check the course name and try again."));
    }
  };

  const addDepartment = async (event) => {
    event.preventDefault();
    setError("");
    if (!selectedCourse) {
      setError("Choose a course before adding a department.");
      return;
    }
    const normalizedName = departmentName.trim();
    if (validateCatalogName("department", normalizedName)) return;
    try {
      await api.post("departments/", { name: normalizedName, course: selectedCourse });
      setDepartmentName("");
      loadData();
    } catch (requestError) {
      setError(getSafeApiError(requestError, "Unable to add the department. Please check the department name and try again."));
    }
  };

  const addSubject = async (event) => {
    event.preventDefault();
    setError("");
    if (!selectedDepartment) {
      setError("Choose a department before adding a subject.");
      return;
    }
    const normalizedName = subjectName.trim();
    if (validateCatalogName("subject", normalizedName)) return;
    try {
      await api.post("subjects/", { name: normalizedName, department: selectedDepartment });
      setSubjectName("");
      loadData();
    } catch (requestError) {
      setError(getSafeApiError(requestError, "Unable to add the subject. Please check the subject name and try again."));
    }
  };

  const deleteItem = async (url, label) => {
    const warning = `Delete ${label}? Related data and attendance records may also be deleted.`;
    if (!window.confirm(warning)) return;
    try {
      await api.delete(url);
      loadData();
    } catch (requestError) {
      setError(getSafeApiError(requestError, `Unable to delete ${label.toLowerCase()}. Please try again later.`));
    }
  };

  const releaseSubject = async (subject) => {
    if (!window.confirm(`Remove ${subject.professor_name} from ${subject.name}?`)) return;
    try {
      await api.post(`subjects/${subject.id}/release/`);
      loadData();
    } catch (requestError) {
      setError(getSafeApiError(requestError, "Unable to remove the professor from this subject. Please try again later."));
    }
  };

  return (
    <>
      <div className="mb-4">
        <p className="text-primary fw-semibold mb-1">SETUP</p>
        <h1 className="h3">Courses &amp; Departments</h1>
      </div>
      {error && <div className="alert alert-danger">{error}</div>}

      <div className="row g-4">
        <div className="col-lg-5">
          <form className="card card-body mb-4" onSubmit={addCourse} noValidate>
            <h2 className="h5">Add course</h2>
            <div className="input-group">
              <input
                className={`form-control${nameErrors.course ? " is-invalid" : ""}`}
                placeholder="For example, B.E"
                value={courseName}
                onChange={(event) => { setCourseName(event.target.value); setError(""); setNameErrors((current) => ({ ...current, course: "" })); }}
                onBlur={() => setCourseName((value) => value.trim())}
                required
                aria-invalid={Boolean(nameErrors.course)}
              />
              <button className="btn btn-primary">Add</button>
            </div>
            {nameErrors.course && <div className="invalid-feedback d-block">{nameErrors.course}</div>}
          </form>

          <form className="card card-body mt-4" onSubmit={addSubject} noValidate>
            <h2 className="h5">Add subject</h2>
            <select
              className="form-select mb-2"
              value={selectedDepartment}
              onChange={(event) => { setSelectedDepartment(event.target.value); setError(""); }}
              required
            >
              <option value="">Choose department</option>
              {departmentList.map((department) => (
                <option key={department.id} value={department.id}>
                  {department.course_name} - {department.name}
                </option>
              ))}
            </select>
            <div className="input-group">
              <input
                className={`form-control${nameErrors.subject ? " is-invalid" : ""}`}
                placeholder="Subject name"
                value={subjectName}
                onChange={(event) => { setSubjectName(event.target.value); setError(""); setNameErrors((current) => ({ ...current, subject: "" })); }}
                onBlur={() => setSubjectName((value) => value.trim())}
                required
                aria-invalid={Boolean(nameErrors.subject)}
              />
              <button className="btn btn-primary" disabled={!selectedDepartment}>Add</button>
            </div>
            {nameErrors.subject && <div className="invalid-feedback d-block">{nameErrors.subject}</div>}
          </form>

          <form className="card card-body" onSubmit={addDepartment} noValidate>
            <h2 className="h5">Add department</h2>
            <select
              className="form-select mb-2"
              value={selectedCourse}
              onChange={(event) => { setSelectedCourse(event.target.value); setError(""); }}
              required
            >
              <option value="">Choose course</option>
              {courseList.map((course) => (
                <option key={course.id} value={course.id}>{course.name}</option>
              ))}
            </select>
            <div className="input-group">
              <input
                className={`form-control${nameErrors.department ? " is-invalid" : ""}`}
                placeholder="Department name"
                value={departmentName}
                onChange={(event) => { setDepartmentName(event.target.value); setError(""); setNameErrors((current) => ({ ...current, department: "" })); }}
                onBlur={() => setDepartmentName((value) => value.trim())}
                required
                aria-invalid={Boolean(nameErrors.department)}
              />
              <button className="btn btn-primary" disabled={!selectedCourse}>Add</button>
            </div>
            {nameErrors.department && <div className="invalid-feedback d-block">{nameErrors.department}</div>}
          </form>
        </div>

        <div className="col-lg-7">
          {courseList.map((course) => (
            <div className="card border-0 shadow-sm mb-3" key={course.id}>
              <div className="card-body">
                <div className="d-flex justify-content-between">
                  <h2 className="h5">{course.name}</h2>
                  <button
                    className="btn btn-sm btn-outline-danger"
                    onClick={() => deleteItem(`courses/${course.id}/`, course.name)}
                  >Delete course</button>
                </div>
                <ul className="list-group list-group-flush">
                  {departmentList
                    .filter((department) => department.course === course.id)
                    .map((department) => (
                      <li className="list-group-item d-flex justify-content-between px-0" key={department.id}>
                        <div>
                          <strong>{department.name}</strong>
                          <div className="d-flex flex-wrap gap-2 mt-2">
                            {subjectList
                              .filter((subject) => subject.department === department.id)
                              .map((subject) => (
                                <span className="badge text-bg-light" key={subject.id}>
                                  {subject.name} · {subject.professor_name ? `Taken by ${subject.professor_name}` : "Not chosen"}
                                  {subject.professor_name && (
                                    <button
                                      className="btn btn-sm btn-link text-danger p-0 ms-2"
                                      onClick={() => releaseSubject(subject)}
                                    >Remove professor</button>
                                  )}
                                  <button
                                    className="btn-close ms-2"
                                    aria-label={`Delete ${subject.name}`}
                                    onClick={() => deleteItem(`subjects/${subject.id}/`, subject.name)}
                                  />
                                </span>
                              ))}
                          </div>
                        </div>
                        <button
                          className="btn btn-sm btn-outline-danger align-self-start"
                          onClick={() => deleteItem(`departments/${department.id}/`, department.name)}
                        >Delete department</button>
                      </li>
                    ))}
                </ul>
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
