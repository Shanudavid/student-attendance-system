import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/api/",
  headers: { "Content-Type": "application/json" },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("attendanceToken");
  if (token) config.headers.Authorization = `Token ${token}`;
  return config;
});

// This interceptor clears expired login data after a protected API call returns 401.
api.interceptors.response.use((response) => response, (error) => {
  if (error.response?.status === 401) {
    localStorage.removeItem("attendanceToken");
    localStorage.removeItem("attendanceUsername");
    localStorage.removeItem("attendanceName");
    localStorage.removeItem("attendanceRole");
    window.location.assign("/login");
  }
  return Promise.reject(error);
});

export default api;
