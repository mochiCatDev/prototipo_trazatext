import { useEffect, useState } from "react";
import { eliminarMovimientoHistorial, getHistorialGeneral, getHistorialPrenda, limpiarHistorial } from "../api/client";
import type {
  EtapaOperacion,
  HistorialGeneralRespuesta,
  HistorialPrendaRespuesta,
  MovimientoHistorialGeneral,
} from "../types";

const ETAPA_LABEL: Record<EtapaOperacion, string> = {
  retiro: "Retiro",
  recepcion: "Recepción en lavandería",
  despacho: "Despacho",
  entrega: "Entrega",
};

function formatearFecha(valor: string): string {
  const d = new Date(valor);
  if (Number.isNaN(d.getTime())) return valor;
  return d.toLocaleString("es-EC", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

type ToastState = { id: number; message: string; tone: "success" | "error" } | null;

export function HistorialPage() {
  const [codigo, setCodigo] = useState("");
  const [data, setData] = useState<HistorialPrendaRespuesta | null>(null);
  const [buscando, setBuscando] = useState(false);
  const [inputError, setInputError] = useState(false);
  const [toast, setToast] = useState<ToastState>(null);

  // Historial general (paginado)
  const [historial, setHistorial] = useState<HistorialGeneralRespuesta | null>(
    null,
  );
  const [page, setPage] = useState(1);
  const [cargandoHistorial, setCargandoHistorial] = useState(false);
  const [errorHistorial, setErrorHistorial] = useState<string | null>(null);

  // Modal confirmación
  const [confirmAction, setConfirmAction] = useState<
    | { type: "delete-one"; id: number; label: string }
    | { type: "clear-all" }
    | null
  >(null);
  const [confirmClosing, setConfirmClosing] = useState(false);
  const [confirmando, setConfirmando] = useState(false);

  function showToast(message: string, tone: "success" | "error" = "success") {
    setToast({ id: Date.now(), message, tone });
  }

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => {
      setToast((current) => (current?.id === toast.id ? null : current));
    }, 5000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  function pedirConfirmacion(action: NonNullable<typeof confirmAction>) {
    setConfirmAction(action);
    setConfirmClosing(false);
  }

  function cerrarConfirmacion() {
    if (confirmando) return;
    setConfirmClosing(true);
    window.setTimeout(() => {
      setConfirmAction(null);
      setConfirmClosing(false);
    }, 200);
  }

  async function ejecutarConfirmacion() {
    if (!confirmAction) return;
    setConfirmando(true);
    setErrorHistorial(null);
    try {
      if (confirmAction.type === "delete-one") {
        await eliminarMovimientoHistorial(confirmAction.id);
        // Si borramos el último de la página, retroceder una página si aplica.
        const nextPage = movimientos.length === 1 && page > 1 ? page - 1 : page;
        await cargarHistorial(nextPage);
        showToast("Movimiento eliminado.");
      } else {
        await limpiarHistorial();
        await cargarHistorial(1);
        showToast("Historial limpio.");
      }
      setConfirmClosing(true);
      window.setTimeout(() => {
        setConfirmAction(null);
        setConfirmClosing(false);
      }, 200);
    } catch (err) {
      setErrorHistorial(err instanceof Error ? err.message : "No se pudo completar la acción.");
    } finally {
      setConfirmando(false);
    }
  }

  async function cargarHistorial(p: number) {
    setCargandoHistorial(true);
    setErrorHistorial(null);
    try {
      const res = await getHistorialGeneral(p, 10);
      setHistorial(res);
      setPage(res.paginacion.page);
    } catch (err) {
      setErrorHistorial(
        err instanceof Error ? err.message : "No se pudo cargar el historial.",
      );
    } finally {
      setCargandoHistorial(false);
    }
  }

  useEffect(() => {
    void cargarHistorial(1);
  }, []);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && confirmAction) cerrarConfirmacion();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [confirmAction, confirmando]);

  async function handleBuscar(e: React.FormEvent) {
    e.preventDefault();
    const valor = codigo.trim();
    if (!valor) return;

    setBuscando(true);
    setData(null);

    try {
      const res = await getHistorialPrenda(valor);
      setData(res);
      setInputError(false);
    } catch {
      setInputError(true);
      showToast("No se encontró una prenda con ese código RFID.", "error");
    } finally {
      setBuscando(false);
    }
  }

  const movimientos: MovimientoHistorialGeneral[] = historial?.movimientos ?? [];
  const pag = historial?.paginacion;

  return (
    <section>
      {toast && (
        <div className="toast-viewport" aria-live="polite" aria-atomic="true">
          <div
            key={toast.id}
            className={`toast-notice ${toast.tone === "success" ? "toast-notice--success toast-notice--short" : "toast-notice--error"}`}
            role="status"
          >
            <div className="toast-notice-icon">
              <i className={`fa-solid ${toast.tone === "success" ? "fa-circle-check" : "fa-circle-exclamation"}`} aria-hidden="true" />
            </div>
            <div className="toast-notice-body">
              <p className="toast-notice-title">{toast.tone === "success" ? "Listo" : "Código no encontrado"}</p>
              <p className="toast-notice-text">{toast.message}</p>
            </div>
          </div>
        </div>
      )}

      <div className="page-header">
        <div>
          <h1 className="page-title">Historial de prendas</h1>
          <p className="page-subtitle">
            Escribe o escanea el código RFID para ver a quién pertenece y por
            dónde ha pasado. Puedes buscar por el código completo o solo por el
            número.
          </p>
        </div>
      </div>

      <div className="historial-toolbar">
        <form
          onSubmit={handleBuscar}
          className="historial-search-form"
        >
          <input
            type="text"
            className={`input ${inputError ? "input-error" : ""}`}
            placeholder="Ej. RFID-00102 o 102"
            value={codigo}
            aria-invalid={inputError}
            onChange={(e) => {
              setCodigo(e.target.value);
              if (inputError) setInputError(false);
            }}
          />
          <button type="submit" className="btn btn-primary" disabled={buscando}>
            <i className="fa-solid fa-magnifying-glass" />
            <span>{buscando ? "Buscando..." : "Buscar"}</span>
          </button>
        </form>

        <button
          type="button"
          className="btn btn-danger btn-action historial-clear-btn"
          disabled={!pag || pag.total === 0 || cargandoHistorial}
          onClick={() => pedirConfirmacion({ type: "clear-all" })}
          title="Eliminar todo el historial"
        >
          <i className="fa-solid fa-trash" />
          <span>Limpiar historial</span>
        </button>
      </div>

      {data && (
        <div className="card" style={{ marginBottom: "20px" }}>
          <div className="form-grid">
            <div>
              <div className="page-subtitle">Código RFID</div>
              <strong>{data.prenda.codigo_rfid}</strong>
            </div>
            <div>
              <div className="page-subtitle">Tipo de prenda</div>
              <strong>{data.prenda.tipo_prenda}</strong>
            </div>
            <div>
              <div className="page-subtitle">Cliente</div>
              <strong>{data.prenda.nombre_cliente}</strong>
            </div>
            <div>
              <div className="page-subtitle">Movimientos registrados</div>
              <strong>{data.movimientos.length}</strong>
            </div>
          </div>

          <h3 style={{ fontSize: "1rem", marginTop: "16px", marginBottom: "8px" }}>
            Recorrido cronológico
          </h3>
          {data.movimientos.length === 0 ? (
            <div className="empty-box">Esta prenda aún no tiene movimientos confirmados.</div>
          ) : (
            <div className="timeline">
              {data.movimientos.map((m) => (
                <div key={m.id_movimiento} className="timeline-item">
                  <div style={{ display: "flex", justifyContent: "space-between", gap: "12px" }}>
                    <span className={`badge badge-${m.etapa}`}>{ETAPA_LABEL[m.etapa]}</span>
                    <span className="page-subtitle">{formatearFecha(m.fecha_hora_lectura)}</span>
                  </div>
                  {m.observaciones && (
                    <p className="page-subtitle" style={{ marginTop: "8px" }}>{m.observaciones}</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="card" style={{ marginBottom: "20px" }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            gap: "12px",
            marginBottom: "14px",
            flexWrap: "wrap",
          }}
        >
          <div>
            <h2 style={{ fontSize: "1.1rem", marginBottom: "4px" }}>
              Historial general
            </h2>
            <p className="page-subtitle" style={{ margin: 0 }}>
              Últimos movimientos registrados.
            </p>
          </div>
          {pag && (
            <div className="page-subtitle">
              {pag.total} movimiento{pag.total === 1 ? "" : "s"} en total
            </div>
          )}
        </div>

        {errorHistorial && <div className="alert-error">{errorHistorial}</div>}

        {cargandoHistorial && !historial ? (
          <div className="empty-box">Cargando historial...</div>
        ) : movimientos.length === 0 ? (
          <div className="empty-box">
            Aún no hay movimientos registrados en el sistema.
          </div>
        ) : (
          <>
            <div className="table-wrapper" style={{ marginBottom: "14px" }}>
              <table>
                <thead>
                  <tr>
                    <th>Fecha / hora</th>
                    <th>Etapa</th>
                    <th>Código RFID</th>
                    <th>Prenda</th>
                    <th>Cliente</th>
                    <th>Operación</th>
                    <th>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {movimientos.map((m) => (
                    <tr key={m.id_movimiento}>
                      <td>{formatearFecha(m.fecha_hora_lectura)}</td>
                      <td>
                        <span className={`badge badge-${m.etapa}`}>
                          {ETAPA_LABEL[m.etapa]}
                        </span>
                      </td>
                      <td>
                        <strong>{m.codigo_rfid}</strong>
                      </td>
                      <td>{m.tipo_prenda}</td>
                      <td>{m.nombre_cliente}</td>
                      <td className="page-subtitle">#{m.id_operacion}</td>
                      <td>
                        <div className="table-actions">
                          <button
                            type="button"
                            className="btn btn-danger btn-action btn-icon"
                            onClick={() => pedirConfirmacion({ type: "delete-one", id: m.id_movimiento, label: m.codigo_rfid })}
                            title="Eliminar este movimiento"
                            aria-label="Eliminar movimiento"
                          >
                            <i className="fa-solid fa-trash" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: "12px",
                flexWrap: "wrap",
              }}
            >
              <span className="page-subtitle">
                Página {pag?.page ?? page} de {pag?.total_pages ?? 1}
              </span>

              <div style={{ display: "flex", gap: "8px" }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => void cargarHistorial((pag?.page ?? page) - 1)}
                  disabled={cargandoHistorial || !pag?.has_prev}
                >
                  <i className="fa-solid fa-arrow-left" />
                  <span>Anterior</span>
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => void cargarHistorial((pag?.page ?? page) + 1)}
                  disabled={cargandoHistorial || !pag?.has_next}
                >
                  <span>Siguiente</span>
                  <i className="fa-solid fa-arrow-right" />
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {confirmAction && (
        <div
          className={`modal-overlay ${confirmClosing ? "is-closing" : "is-open"}`}
          onMouseDown={(e) => e.target === e.currentTarget && cerrarConfirmacion()}
        >
          <div className={`modal-panel ${confirmClosing ? "is-closing" : "is-open"}`} role="dialog" aria-modal="true" aria-label="Confirmar eliminación">
            <div className="modal-header">
              <div>
                <h2 className="modal-title">
                  {confirmAction.type === "clear-all" ? "Limpiar historial" : "Eliminar movimiento"}
                </h2>
                <p className="page-subtitle" style={{ margin: 0 }}>
                  Esta acción no se puede deshacer.
                </p>
              </div>
              <button type="button" className="modal-close" onClick={cerrarConfirmacion} aria-label="Cerrar">
                <i className="fa-solid fa-xmark" />
              </button>
            </div>
            <div className="modal-body">
              {confirmAction.type === "clear-all" ? (
                <p>¿Seguro que deseas eliminar <strong>todo el historial</strong> (movimientos y operaciones)? Las prendas y clientes no se eliminarán.</p>
              ) : (
                <p>¿Seguro que deseas eliminar este movimiento del historial{confirmAction.label ? <> (<strong>{confirmAction.label}</strong>)</> : ""}?</p>
              )}
            </div>
            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={cerrarConfirmacion} disabled={confirmando}>Cancelar</button>
              <button type="button" className="btn btn-danger" onClick={() => void ejecutarConfirmacion()} disabled={confirmando}>
                {confirmando ? "Eliminando..." : "Sí, eliminar"}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
