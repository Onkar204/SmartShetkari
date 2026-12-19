import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import ApplicationDetail from "./pages/ApplicationDetail";
import Applications from "./pages/Applications";
import Reports from "./pages/Reports";
import Sidebar from "./components/Sidebar";
import Notifications from "./pages/Notifications";
import SchemeManagement from "./pages/SchemeManagement";
import SchemeList from "./pages/SchemeList";
const ProtectedLayout = ({ children }) => {
  const { officer, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-gray-400">Loading...</p>
      </div>
    );
  }

  if (!officer) {
    return <Navigate to="/login" />;
  }

  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="flex-1 overflow-auto">{children}</main>
    </div>
  );
};

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route
            path="/dashboard"
            element={
              <ProtectedLayout>
                <Dashboard />
              </ProtectedLayout>
            }
          />
          <Route
            path="/applications"
            element={
              <ProtectedLayout>
                <Applications />
              </ProtectedLayout>
            }
          />
          <Route
            path="/applications/:id"
            element={
              <ProtectedLayout>
                <ApplicationDetail />
              </ProtectedLayout>
            }
          />
          <Route
            path="/schemes"
            element={
              <ProtectedLayout>
                <SchemeManagement />
              </ProtectedLayout>
            }
          />
          <Route
            path="/reports"
            element={
              <ProtectedLayout>
                <Reports />
              </ProtectedLayout>
            }
          />
          <Route
            path="/schemes"
            element={
              <ProtectedLayout>
                <SchemeList />
              </ProtectedLayout>
            }
          />
          <Route
            path="/schemes/add"
            element={
              <ProtectedLayout>
                <SchemeManagement />
              </ProtectedLayout>
            }
          />
          <Route
            path="/notifications"
            element={
              <ProtectedLayout>
                <Notifications />
              </ProtectedLayout>
            }
          />
          <Route path="/" element={<Navigate to="/dashboard" />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
