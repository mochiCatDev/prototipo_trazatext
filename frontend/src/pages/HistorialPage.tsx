import { useState } from "react";
import { getHistorialPrenda } from "../api/client";
import type { EtapaOperacion, HistorialPrendaRespuesta } from "../types";

const ETAPA_LABEL: Record<EtapaOperacion, string> = {
  retiro: "Retiro",
  recepcion: "Recepción en lavandería",
  despacho: "Despacho",
  entrega: "Entrega",
};

export function HistorialPage() {
  const [codigo, setCodigo] = useState("");
  const [data, setData] = useState<HistorialPrendaRespuesta | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [buscando, setBuscando] = useState(false);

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
      setError(
        err instanceof Error ? err.message : "No se encontró la prenda.",
      );
    } finally {
      setBuscando(false);
    }
  }

  return (
    <section>
      <div className="page-header">
        <div>
          <h1 className="page-title">Historial de prendas</h1>
          <p className="page-subtitle">
            Escribe o escanea el código RFID para ver a quién pertenece y por
            dónde ha pasado.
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
          placeholder="Ej. RFID-000145"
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
        <>
          <div className="card">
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
          </div>

          <h2 style={{ fontSize: "1.1rem", marginBottom: "8px" }}>
            Recorrido cronológico
          </h2>
          {data.movimientos.length === 0 ? (
            <div className="empty-box">
              Esta prenda aún no tiene movimientos confirmados.
            </div>
          ) : (
            <div className="timeline">
              {data.movimientos.map((m) => (
                <div key={m.id_movimiento} className="timeline-item">
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      gap: "12px",
                    }}
                  >
                    <span className={`badge badge-${m.etapa}`}>
                      {ETAPA_LABEL[m.etapa]}
                    </span>
                    <span className="page-subtitle">
                      {m.fecha_hora_lectura}
                    </span>
                  </div>
                  {m.observaciones && (
                    <p className="page-subtitle" style={{ marginTop: "8px" }}>
                      {m.observaciones}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </section>
  );
}
