import { useEffect, useState } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { checkBackendHealth } from "./api/client";
import { Navbar } from "./components/Navbar";
import { ClientesPrendasPage } from "./pages/ClientesPrendasPage";
import { GuiaOperacionPage } from "./pages/GuiaOperacionPage";
import { HistorialPage } from "./pages/HistorialPage";
import { OperacionesPage } from "./pages/OperacionesPage";
import { ReportesPage } from "./pages/ReportesPage";

export function App() {
  const [conectado, setConectado] = useState<boolean>(true);

  useEffect(() => {
    checkBackendHealth().then(setConectado);
  }, []);

  return (
    <BrowserRouter>
      <Navbar />
      {!conectado && (
        <div className="status-banner">
          No se detecta conexión con http://localhost:3001/api. Inicia el
          backend para guardar datos.
        </div>
      )}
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
    </BrowserRouter>
  );
}

export default App;
