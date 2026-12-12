import { useEffect, useState } from "react";
import { getHistorialGeneral, getHistorialPrenda } from "../api/client";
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

export function HistorialPage() {
  const [codigo, setCodigo] = useState("");
  const [data, setData] = useState<HistorialPrendaRespuesta | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [buscando, setBuscando] = useState(false);

  // Historial general (paginado)
  const [historial, setHistorial] = useState<HistorialGeneralRespuesta | null>(
    null,
  );
  const [page, setPage] = useState(1);
  const [cargandoHistorial, setCargandoHistorial] = useState(false);
  const [errorHistorial, setErrorHistorial] = useState<string | null>(null);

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

  async function handleBuscar(e: React.FormEvent) {
    e.preventDefault();
    if (!codigo.trim()) return;

    setBuscando(true);
    setError(null);
    setData(null);

    try {
      const res = await getHistorialPrenda(codigo);
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se encontró la prenda.");
    } finally {
      setBuscando(false);
    }
  }

  const movimientos: MovimientoHistorialGeneral[] = historial?.movimientos ?? [];
  const pag = historial?.paginacion;

  return (
    <section>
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

      <form
        onSubmit={handleBuscar}
        style={{
          display: "flex",
          gap: "10px",
          marginBottom: "20px",
          flexWrap: "wrap",
        }}
      >
        <input
          type="text"
          className="input"
          style={{ maxWidth: "420px" }}
          placeholder="Ej. RFID-00102 o 102"
          value={codigo}
          onChange={(e) => setCodigo(e.target.value)}
        />
        <button type="submit" className="btn btn-primary" disabled={buscando}>
          <i className="fa-solid fa-magnifying-glass" />
          <span>{buscando ? "Buscando..." : "Buscar"}</span>
        </button>
      </form>

      {error && <div className="alert-error">{error}</div>}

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
    </section>
  );
}
