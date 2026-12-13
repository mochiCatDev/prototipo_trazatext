import { useEffect, useState } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { checkBackendHealth } from "./api/client";
import { Sidebar } from "./components/Sidebar";
import { ClientesPrendasPage } from "./pages/ClientesPrendasPage";
import { GuiaOperacionPage } from "./pages/GuiaOperacionPage";
import { HistorialPage } from "./pages/HistorialPage";
import { OperacionesPage } from "./pages/OperacionesPage";
import { ReportesPage } from "./pages/ReportesPage";

export function App() {
  const [conectado, setConectado] = useState<boolean>(true);
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(() => {
    if (typeof window === "undefined") return true;
    return window.innerWidth > 800;
  });

  useEffect(() => {
    checkBackendHealth().then(setConectado);
  }, []);

  return (
    <BrowserRouter>
      <div className={`app-shell ${sidebarOpen ? "sidebar-open" : "sidebar-collapsed"}`}>
        <Sidebar
          open={sidebarOpen}
          onToggle={() => setSidebarOpen((v) => !v)}
          onNavigate={() => {
            if (window.innerWidth <= 800) setSidebarOpen(false);
          }}
        />
        {sidebarOpen && (
          <button
            type="button"
            className="sidebar-backdrop"
            aria-label="Cerrar menú"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        <div className="app-main">
          {!conectado && (
            <div className="status-banner">
              No se detecta conexión con http:
              backend para guardar datos.
            </div>
          )}

          <div className="mobile-topbar">
            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setSidebarOpen((v) => !v)}
              aria-label={sidebarOpen ? "Cerrar menú" : "Abrir menú"}
              aria-expanded={sidebarOpen}
            >
              <i className={`fa-solid ${sidebarOpen ? "fa-xmark" : "fa-bars"}`} />
            </button>
            <img className="brand-logo brand-logo--mobile" src="/trazatex.svg" alt="" aria-hidden="true" />
            <span className="mobile-topbar-title">TrazaTex</span>
          </div>

          <main className="container">
            <Routes>
              <Route path="/" element={<Navigate to="/operaciones" replace />} />
              <Route path="/operaciones" element={<OperacionesPage />} />
              <Route path="/operaciones/:id/guia" element={<GuiaOperacionPage />} />
              <Route path="/historial" element={<HistorialPage />} />
              <Route path="/clientes-prendas" element={<ClientesPrendasPage />} />
              <Route path="/reportes" element={<ReportesPage />} />
            </Routes>
          </main>
        </div>
      </div>
    </BrowserRouter>
  );
}

export default App;
