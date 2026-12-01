import { useContext, useEffect, useState } from "react";
import api from "../api/axios";
import { getSafeApiError, responseFieldErrors } from "../api/errorMessages";
import CourseDepartmentSelect from "../components/CourseDepartmentSelect";
import { AuthContext } from "../context/AuthContext";
import { validateEmail, validatePersonName } from "../validation";

// This page lets admins manage students while professors can only view them.
export default function Students() {
  const [studentList, setStudentList] = useState([]);
  const [courseId, setCourseId] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [form, setForm] = useState({ roll_no: "", name: "", email: "" });
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const auth = useContext(AuthContext);

  const loadStudents = () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (courseId) params.set("course", courseId);
    if (departmentId) params.set("department", departmentId);
    api.get(`students/?${params}`)
      .then((response) => setStudentList(response.data))
      .catch((requestError) => setError(getSafeApiError(requestError, "Unable to load students. Please try again later.")))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadStudents();
  }, [courseId, departmentId]);

  const handleCourseChange = (value) => {
    setError("");
    setCourseId(value);
    setDepartmentId("");
  };

  const updateFormField = (field, value) => {
    setError("");
    setForm((current) => ({ ...current, [field]: value }));
    setFieldErrors((current) => ({ ...current, [field]: "" }));
  };

  const trimFormField = (field) => {
    setForm((current) => ({ ...current, [field]: current[field].trim() }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setMessage("");
    if (!departmentId) {
      setError("Choose a department before saving the student.");
      return;
    }
    const trimmedForm = { ...form, roll_no: form.roll_no.trim(), name: form.name.trim(), email: form.email.trim() };
    const validationErrors = {
      roll_no: trimmedForm.roll_no ? "" : "Roll number is required.",
      name: validatePersonName(trimmedForm.name),
      email: validateEmail(trimmedForm.email),
    };
    setFieldErrors(validationErrors);
    if (Object.values(validationErrors).some(Boolean)) return;

    setForm(trimmedForm);
    const studentData = { ...trimmedForm, department: departmentId };
    try {
      if (editingId !== null) {
        await api.put(`students/${editingId}/`, studentData);
      } else {
        await api.post("students/", studentData);
      }
      setMessage(editingId !== null ? "Student updated." : "Student added.");
      setForm({ roll_no: "", name: "", email: "" });
      setEditingId(null);
      loadStudents();
    } catch (requestError) {
      const responseErrors = requestError.response?.data || {};
      const nextFieldErrors = responseFieldErrors(responseErrors, ["roll_no", "name", "email"], trimmedForm);
      setFieldErrors(nextFieldErrors);
      setError(Object.keys(nextFieldErrors).length ? "" : getSafeApiError(requestError, "Unable to save the student. Please try again."));
    }
  };

  const handleEdit = (student) => {
    setError("");
    setFieldErrors({});
    setEditingId(student.id);
    setCourseId(String(student.course));
    setDepartmentId(String(student.department));
    setForm({ roll_no: student.roll_no, name: student.name, email: student.email });
  };

  const handleDelete = async (studentId) => {
    if (!window.confirm("Delete this student and their attendance records?")) return;
    try {
      await api.delete(`students/${studentId}/`);
      loadStudents();
    } catch (requestError) {
      setError(getSafeApiError(requestError, "Unable to delete the student. Please try again later."));
    }
  };

  const handleCsvImport = (event) => {
    const file = event.target.files[0];
    event.target.value = "";
    setError("");
    setMessage("");
    if (!file || !departmentId) {
      setError("Choose a department before importing a CSV file.");
      return;
    }

    const reader = new FileReader();
    reader.onload = async () => {
      const lines = String(reader.result).split(/\r?\n/).filter((line) => line.trim());
      if (lines.length < 2) {
        setError("The CSV file must have a header and at least one student row.");
        return;
      }

      const headers = parseCsvLine(lines[0]);
      const rollIndex = headers.indexOf("roll_no");
      const nameIndex = headers.indexOf("name");
      const emailIndex = headers.indexOf("email");
      if (rollIndex < 0 || nameIndex < 0 || emailIndex < 0) {
        setError("CSV columns must be roll_no, name, email.");
        return;
      }

      let importedCount = 0;
      const rowErrors = [];
      for (let lineIndex = 1; lineIndex < lines.length; lineIndex += 1) {
        const values = parseCsvLine(lines[lineIndex]);
        const studentData = {
          roll_no: values[rollIndex] || "",
          name: values[nameIndex] || "",
          email: values[emailIndex] || "",
          department: departmentId,
        };
        try {
          await api.post("students/", studentData);
          importedCount += 1;
        } catch (requestError) {
          rowErrors.push(`Row ${lineIndex + 1}: Unable to import this student. Check the row details and try again.`);
        }
      }

      setMessage(`Imported ${importedCount} student(s).`);
      if (rowErrors.length) setError(rowErrors.join(" "));
      loadStudents();
    };
    reader.onerror = () => setError("Unable to read the CSV file. Please choose the file and try again.");
    reader.readAsText(file);
  };

  const handleCancelEdit = () => {
    setError("");
    setEditingId(null);
    setForm({ roll_no: "", name: "", email: "" });
    setFieldErrors({});
  };

  return (
    <>
      <div className="mb-4">
        <p className="text-primary fw-semibold mb-1">PEOPLE</p>
        <h1 className="h3">Students</h1>
        <p className="text-secondary">
          {auth.role === "admin" ? "Manage student records." : "View students in your assigned departments."}
        </p>
      </div>

      <CourseDepartmentSelect
        courseId={courseId}
        departmentId={departmentId}
        onCourseChange={handleCourseChange}
        onDepartmentChange={(value) => { setDepartmentId(value); setError(""); }}
      />
      {error && <div className="alert alert-danger">{error}</div>}
      {message && <div className="alert alert-success">{message}</div>}

      {auth.role === "admin" && (
        <>
          <form className="card card-body mb-3" onSubmit={handleSubmit} noValidate>
            <h2 className="h5">{editingId !== null ? "Edit student" : "Add student"}</h2>
            <div className="row g-2">
              <div className="col-md-3">
                <input className={`form-control${fieldErrors.roll_no ? " is-invalid" : ""}`} placeholder="Roll no" value={form.roll_no} onChange={(event) => updateFormField("roll_no", event.target.value)} onBlur={() => trimFormField("roll_no")} required aria-invalid={Boolean(fieldErrors.roll_no)} />
                {fieldErrors.roll_no && <div className="invalid-feedback d-block">{fieldErrors.roll_no}</div>}
              </div>
              <div className="col-md-3">
                <input className={`form-control${fieldErrors.name ? " is-invalid" : ""}`} placeholder="Name" value={form.name} onChange={(event) => updateFormField("name", event.target.value)} onBlur={() => trimFormField("name")} required aria-invalid={Boolean(fieldErrors.name)} />
                {fieldErrors.name && <div className="invalid-feedback d-block">{fieldErrors.name}</div>}
              </div>
              <div className="col-md-3">
                <input className={`form-control${fieldErrors.email ? " is-invalid" : ""}`} type="email" placeholder="Email (optional)" value={form.email} onChange={(event) => updateFormField("email", event.target.value)} onBlur={() => trimFormField("email")} aria-invalid={Boolean(fieldErrors.email)} />
                {fieldErrors.email && <div className="invalid-feedback d-block">{fieldErrors.email}</div>}
              </div>
              <div className="col-md-3 d-flex gap-2">
                <button className="btn btn-primary" disabled={!departmentId}>{editingId !== null ? "Save" : "Add"}</button>
                {editingId !== null && <button type="button" className="btn btn-outline-secondary" onClick={handleCancelEdit}>Cancel</button>}
              </div>
            </div>
          </form>

          <div className="card card-body mb-4">
            <h2 className="h6">Import CSV</h2>
            <p className="small text-secondary mb-2">Use columns: roll_no, name, email. Import adds students to the selected department.</p>
            <input className="form-control" type="file" accept=".csv,text/csv" onChange={handleCsvImport} disabled={!departmentId} />
          </div>
        </>
      )}

      <div className="card border-0 shadow-sm">
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead>
              <tr>
                <th>Roll no</th><th>Name</th><th>Email</th><th>Course</th><th>Department</th>
                {auth.role === "admin" && <th>Actions</th>}
              </tr>
            </thead>
            <tbody>
              {studentList.map((student) => (
                <tr key={student.id}>
                  <td>{student.roll_no}</td><td>{student.name}</td><td>{student.email || "-"}</td>
                  <td>{student.course_name}</td><td>{student.department_name}</td>
                  {auth.role === "admin" && (
                    <td>
                      <button type="button" className="btn btn-sm btn-outline-primary me-2" onClick={() => handleEdit(student)}>Edit</button>
                      <button className="btn btn-sm btn-outline-danger" onClick={() => handleDelete(student.id)}>Delete</button>
                    </td>
                  )}
                </tr>
              ))}
              {!loading && !studentList.length && (
                <tr><td colSpan={auth.role === "admin" ? "6" : "5"} className="text-center text-secondary py-4">No students found.</td></tr>
              )}
            </tbody>
          </table>
        </div>
        {loading && <div className="p-3">Loading students...</div>}
      </div>
    </>
  );
}

// This small parser handles commas and quoted values in a single CSV row.
function parseCsvLine(line) {
  const values = [];
  let value = "";
  let insideQuotes = false;
  for (let index = 0; index < line.length; index += 1) {
    const character = line[index];
    if (character === '"' && line[index + 1] === '"') {
      value += '"';
      index += 1;
    } else if (character === '"') {
      insideQuotes = !insideQuotes;
    } else if (character === "," && !insideQuotes) {
      values.push(value.trim());
      value = "";
    } else {
      value += character;
    }
  }
  values.push(value.trim());
  return values;
}
