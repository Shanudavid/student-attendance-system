import { useEffect, useState } from "react";
import api from "../api/axios";
import { getSafeApiError, responseFieldErrors } from "../api/errorMessages";
import { validateEmail, validatePassword, validatePersonName } from "../validation";

// This admin page creates professor accounts and manages department access.
export default function Professors() {
  const [courseList, setCourseList] = useState([]);
  const [departmentList, setDepartmentList] = useState([]);
  const [professorList, setProfessorList] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [selectedDepartments, setSelectedDepartments] = useState([]);
  const [form, setForm] = useState({
    username: "",
    password: "",
    first_name: "",
    last_name: "",
    email: "",
  });
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});

  const loadData = async () => {
    try {
      const courses = await api.get("courses/");
      const departments = await api.get("departments/");
      const professors = await api.get("professors/");
      setCourseList(courses.data);
      setDepartmentList(departments.data);
      setProfessorList(professors.data);
    } catch (requestError) {
      setError(getSafeApiError(requestError, "Unable to load professor data. Please try again later."));
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setSelectedDepartments([]);
    setForm({ username: "", password: "", first_name: "", last_name: "", email: "" });
    setFieldErrors({});
  };

  const updateFormField = (field, value) => {
    setError("");
    setForm((current) => ({ ...current, [field]: value }));
    setFieldErrors((current) => ({ ...current, [field]: "" }));
  };

  const trimFormField = (field) => {
    setForm((current) => ({ ...current, [field]: current[field].trim() }));
  };

  const handleDepartmentChange = (departmentId) => {
    const id = Number(departmentId);
    if (selectedDepartments.includes(id)) {
      setSelectedDepartments(selectedDepartments.filter((selectedId) => selectedId !== id));
    } else {
      setSelectedDepartments([...selectedDepartments, id]);
    }
  };

  const handleEdit = (professor) => {
    setError("");
    setEditingId(professor.id);
    setSelectedDepartments(professor.departments);
    setFieldErrors({});
    setForm({
      username: professor.username,
      password: "",
      first_name: professor.first_name,
      last_name: professor.last_name,
      email: professor.email,
    });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    const trimmedForm = {
      ...form,
      username: form.username.trim(),
      first_name: form.first_name.trim(),
      last_name: form.last_name.trim(),
      email: form.email.trim(),
    };
    const validationErrors = {
      username: trimmedForm.username ? "" : "Username is required.",
      first_name: validatePersonName(trimmedForm.first_name),
      last_name: validatePersonName(trimmedForm.last_name),
      email: validateEmail(trimmedForm.email),
      password: validatePassword(trimmedForm.password, { required: editingId === null }),
    };
    setFieldErrors(validationErrors);
    if (Object.values(validationErrors).some(Boolean)) return;

    setForm(trimmedForm);
    const professorData = { ...trimmedForm, departments: selectedDepartments };
    if (editingId !== null && !professorData.password) delete professorData.password;

    try {
      if (editingId !== null) {
        await api.put(`professors/${editingId}/`, professorData);
      } else {
        await api.post("professors/", professorData);
      }
      resetForm();
      loadData();
    } catch (requestError) {
      const responseErrors = requestError.response?.data || {};
      const requiredFields = ["username", "first_name", "last_name", ...(editingId === null ? ["password"] : [])];
      const nextFieldErrors = responseFieldErrors(responseErrors, ["username", "first_name", "last_name", "email", "password"], trimmedForm, requiredFields);
      setFieldErrors(nextFieldErrors);
      setError(Object.keys(nextFieldErrors).length ? "" : getSafeApiError(requestError, "Unable to save the professor. Please try again."));
    }
  };

  const handleDelete = async (professor) => {
    if (!window.confirm(`Delete professor ${professor.username}?`)) return;
    try {
      await api.delete(`professors/${professor.id}/`);
      loadData();
    } catch (requestError) {
      setError(getSafeApiError(requestError, "Unable to delete the professor. Please try again later."));
    }
  };

  return (
    <>
      <div className="mb-4">
        <p className="text-primary fw-semibold mb-1">ACCESS</p>
        <h1 className="h3">Professors</h1>
      </div>
      {error && <div className="alert alert-danger">{error}</div>}

      <form className="card card-body mb-4" onSubmit={handleSubmit} noValidate>
        <h2 className="h5">{editingId !== null ? "Edit professor" : "Create professor"}</h2>
        <div className="row g-2 mb-3">
          <div className="col-md-4">
            <input
              className={`form-control${fieldErrors.username ? " is-invalid" : ""}`}
              placeholder="Username"
              value={form.username}
              onChange={(event) => updateFormField("username", event.target.value)}
              onBlur={() => trimFormField("username")}
              required
              aria-invalid={Boolean(fieldErrors.username)}
            />
            {fieldErrors.username && <div className="invalid-feedback d-block">{fieldErrors.username}</div>}
          </div>
          <div className="col-md-4">
            <input
              className={`form-control${fieldErrors.password ? " is-invalid" : ""}`}
              type="password"
              placeholder={editingId !== null ? "New password (optional)" : "Password (8+ characters)"}
              value={form.password}
              onChange={(event) => updateFormField("password", event.target.value)}
              required={editingId === null}
              minLength="8"
              aria-invalid={Boolean(fieldErrors.password)}
            />
            {fieldErrors.password && <div className="invalid-feedback d-block">{fieldErrors.password}</div>}
          </div>
          <div className="col-md-2">
            <input className={`form-control${fieldErrors.first_name ? " is-invalid" : ""}`} placeholder="First name" value={form.first_name} onChange={(event) => updateFormField("first_name", event.target.value)} onBlur={() => trimFormField("first_name")} required aria-invalid={Boolean(fieldErrors.first_name)} />
            {fieldErrors.first_name && <div className="invalid-feedback d-block">{fieldErrors.first_name}</div>}
          </div>
          <div className="col-md-2">
            <input className={`form-control${fieldErrors.last_name ? " is-invalid" : ""}`} placeholder="Last name" value={form.last_name} onChange={(event) => updateFormField("last_name", event.target.value)} onBlur={() => trimFormField("last_name")} required aria-invalid={Boolean(fieldErrors.last_name)} />
            {fieldErrors.last_name && <div className="invalid-feedback d-block">{fieldErrors.last_name}</div>}
          </div>
          <div className="col-md-5">
            <input className={`form-control${fieldErrors.email ? " is-invalid" : ""}`} type="email" placeholder="Email (optional)" value={form.email} onChange={(event) => updateFormField("email", event.target.value)} onBlur={() => trimFormField("email")} aria-invalid={Boolean(fieldErrors.email)} />
            {fieldErrors.email && <div className="invalid-feedback d-block">{fieldErrors.email}</div>}
          </div>
        </div>

        <h3 className="h6">Assign departments</h3>
        {courseList.map((course) => (
          <div className="mb-2" key={course.id}>
            <strong>{course.name}</strong>
            <div className="d-flex flex-wrap gap-3">
              {departmentList
                .filter((department) => department.course === course.id)
                .map((department) => (
                  <label key={department.id} className="form-check">
                    <input
                      className="form-check-input"
                      type="checkbox"
                      checked={selectedDepartments.includes(department.id)}
                      onChange={() => handleDepartmentChange(department.id)}
                    />
                    <span className="form-check-label">{department.name}</span>
                  </label>
                ))}
            </div>
          </div>
        ))}
        <div className="mt-3">
          <button className="btn btn-primary me-2">{editingId !== null ? "Save changes" : "Create professor"}</button>
          {editingId !== null && <button type="button" className="btn btn-outline-secondary" onClick={resetForm}>Cancel</button>}
        </div>
      </form>

      <div className="card border-0 shadow-sm">
        <div className="table-responsive">
          <table className="table align-middle mb-0">
            <thead><tr><th>Username</th><th>Name</th><th>Assigned departments</th><th></th></tr></thead>
            <tbody>
              {professorList.map((professor) => (
                <tr key={professor.id}>
                  <td>{professor.username}</td>
                  <td>{professor.first_name} {professor.last_name}</td>
                  <td>
                    {professor.department_names.map((name) => (
                      <span className="badge text-bg-light me-1" key={name}>{name}</span>
                    ))}
                  </td>
                  <td className="text-end">
                    <button type="button" className="btn btn-sm btn-outline-primary me-2" onClick={() => handleEdit(professor)}>Edit</button>
                    <button className="btn btn-sm btn-outline-danger" onClick={() => handleDelete(professor)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
