import { useCallback, useEffect, useState } from "react";
import { Navigate, Route, Routes } from "react-router-dom";

import { api } from "./api";
import Layout from "./components/Layout";
import Login from "./components/Login";
import { Toast } from "./components/UI";
import Dashboard from "./pages/Dashboard";
import Bookings from "./pages/Bookings";
import Enquiries from "./pages/Enquiries";
import CollectionPage from "./pages/CollectionPage";
import Settings from "./pages/Settings";

export default function App() {
  const [admin, setAdmin] = useState(null);
  const [checking, setChecking] = useState(true);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    let active = true;

    api
      .me()
      .then((data) => active && setAdmin(data.admin))
      .catch(() => active && setAdmin(null))
      .finally(() => active && setChecking(false));

    return () => {
      active = false;
    };
  }, []);

  const notify = useCallback((message, type = "success") => {
    setToast({ message, type, id: Date.now() });
  }, []);

  const logout = useCallback(async () => {
    await api.logout().catch(() => { });
    setAdmin(null);
  }, []);

  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ink-950 text-sm text-bone-400">
        Loading studio...
      </div>
    );
  }

  return (
    <>
      <Routes>
        <Route
          path="/login"
          element={admin ? <Navigate to="/" replace /> : <Login onLogin={setAdmin} />}
        />
        <Route
          element={
            admin ? (
              <Layout admin={admin} onLogout={logout} />
            ) : (
              <Navigate to="/login" replace />
            )
          }
        >
          <Route index element={<Dashboard />} />
          <Route path="bookings" element={<Bookings notify={notify} />} />
          <Route path="enquiries" element={<Enquiries notify={notify} />} />
          <Route path="services" element={<CollectionPage key="services" resource="services" notify={notify} />} />
          <Route path="barbers" element={<CollectionPage key="barbers" resource="barbers" notify={notify} />} />
          <Route path="gallery" element={<CollectionPage key="gallery" resource="gallery" notify={notify} />} />
          <Route path="reviews" element={<CollectionPage key="testimonials" resource="testimonials" notify={notify} />} />
          <Route path="settings" element={<Settings notify={notify} />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <Toast toast={toast} onClose={() => setToast(null)} />
    </>
  );
}
