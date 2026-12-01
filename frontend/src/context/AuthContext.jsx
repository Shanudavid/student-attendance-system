import { createContext, useState } from "react";

export const AuthContext = createContext(null);

// This context keeps the signed-in user's simple login details available to pages.
export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(() => ({
    token: localStorage.getItem("attendanceToken"),
    username: localStorage.getItem("attendanceUsername"),
    name: localStorage.getItem("attendanceName"),
    role: localStorage.getItem("attendanceRole"),
  }));

  const signIn = (loginData) => {
    localStorage.setItem("attendanceToken", loginData.token);
    localStorage.setItem("attendanceUsername", loginData.username);
    localStorage.setItem("attendanceName", loginData.name || loginData.username);
    localStorage.setItem("attendanceRole", loginData.role);
    setAuth(loginData);
  };

  const signOut = () => {
    localStorage.removeItem("attendanceToken");
    localStorage.removeItem("attendanceUsername");
    localStorage.removeItem("attendanceName");
    localStorage.removeItem("attendanceRole");
    setAuth({ token: null, username: null, name: null, role: null });
  };

  return <AuthContext.Provider value={{ ...auth, signIn, signOut }}>{children}</AuthContext.Provider>;
}

