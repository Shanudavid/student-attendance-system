import { useContext, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";
import { AuthContext } from "../context/AuthContext";

// This page signs a professor or admin in with a username and password.
export default function Login() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const auth = useContext(AuthContext);
  const navigate = useNavigate();

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    const normalizedUsername = username.trim();
    const validationErrors = {
      username: normalizedUsername ? "" : "Username is required.",
      password: password ? "" : "Password is required.",
    };
    setFieldErrors(validationErrors);
    if (Object.values(validationErrors).some(Boolean)) return;

    setUsername(normalizedUsername);
    try {
      const response = await api.post("auth/login/", { username: normalizedUsername, password });
      auth.signIn(response.data);
      navigate("/", { replace: true });
    } catch (requestError) {
      setPassword("");
      if ([400, 401].includes(requestError.response?.status)) {
        setError("Invalid email or password.");
      } else if (requestError.response?.status === 403) {
        setError("This account cannot sign in. Contact your administrator.");
      } else {
        setError("Unable to log in at the moment. Please try again later.");
      }
    }
  };

  return (
    <main className="min-vh-100 d-flex align-items-center bg-light">
      <div className="card shadow-sm border-0 p-4 mx-auto" style={{ maxWidth: "420px", width: "calc(100% - 2rem)" }}>
        <p className="text-primary fw-semibold mb-2">CAMPUS ATTENDANCE</p>
        <h1 className="h3">Welcome back</h1>
        <p className="text-secondary">Sign in with your staff account.</p>
        {error && <div className="alert alert-danger">{error}</div>}

        <form onSubmit={handleSubmit} noValidate>
          <label className="form-label" htmlFor="username">Username</label>
          <input
            id="username"
            className={`form-control${fieldErrors.username ? " is-invalid" : " mb-3"}`}
            autoComplete="username"
            value={username}
            onChange={(event) => { setUsername(event.target.value); setError(""); setFieldErrors((current) => ({ ...current, username: "" })); }}
            onBlur={() => setUsername((value) => value.trim())}
            required
            aria-invalid={Boolean(fieldErrors.username)}
          />
          {fieldErrors.username && <div className="invalid-feedback d-block mb-3">{fieldErrors.username}</div>}
          <label className="form-label" htmlFor="password">Password</label>
          <input
            id="password"
            type="password"
            className={`form-control${fieldErrors.password ? " is-invalid" : " mb-4"}`}
            autoComplete="current-password"
            value={password}
            onChange={(event) => { setPassword(event.target.value); setError(""); setFieldErrors((current) => ({ ...current, password: "" })); }}
            required
            aria-invalid={Boolean(fieldErrors.password)}
          />
          {fieldErrors.password && <div className="invalid-feedback d-block mb-4">{fieldErrors.password}</div>}
          <button className="btn btn-primary w-100">Sign in</button>
        </form>
      </div>
    </main>
  );
}
