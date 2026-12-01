import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import CourseDepartments from "./pages/CourseDepartments";
import Dashboard from "./pages/Dashboard";
import AttendanceHistory from "./pages/AttendanceHistory";
import Login from "./pages/Login";
import MarkAttendance from "./pages/MarkAttendance";
import Professors from "./pages/Professors";
import Report from "./pages/Report";
import Students from "./pages/Students";
import Profile from "./pages/Profile";
import MySubjects from "./pages/MySubjects";
import SignedInPage from "./components/SignedInPage";

// This component connects each URL to its page and role rule.
function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/" element={<SignedInPage><Dashboard /></SignedInPage>} />
      <Route path="/courses" element={<SignedInPage adminOnly><CourseDepartments /></SignedInPage>} />
      <Route path="/professors" element={<SignedInPage adminOnly><Professors /></SignedInPage>} />
      <Route path="/students" element={<SignedInPage><Students /></SignedInPage>} />
      <Route path="/attendance" element={<SignedInPage professorOnly><MarkAttendance /></SignedInPage>} />
      <Route path="/history" element={<SignedInPage professorOnly><AttendanceHistory /></SignedInPage>} />
      <Route path="/profile" element={<SignedInPage professorOnly><Profile /></SignedInPage>} />
      <Route path="/subjects" element={<SignedInPage professorOnly><MySubjects /></SignedInPage>} />
      <Route path="/report" element={<SignedInPage professorOnly><Report /></SignedInPage>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

// This component starts routing and shares auth details with all pages.
export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}
