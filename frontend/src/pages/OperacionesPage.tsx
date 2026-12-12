import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  confirmarOperacion,
  getClientes,
  previsualizarOperacion,
} from "../api/client";
import type { Cliente, EtapaOperacion, PrevisualizacionRespuesta } from "../types";

const ETAPA_LABEL: Record<EtapaOperacion, string> = {
  retiro: "Retiro",
  recepcion: "Recepción en lavandería",
  despacho: "Despacho",
  entrega: "Entrega",
};

export function OperacionesPage() {
  const navigate = useNavigate();
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [mostrarImportador, setMostrarImportador] = useState(false);

  const [idCliente, setIdCliente] = useState<string>("");
  const [etapa, setEtapa] = useState<EtapaOperacion>("recepcion");
  const [observaciones, setObservaciones] = useState("");
  const [archivo, setArchivo] = useState<File | null>(null);

  const [preview, setPreview] = useState<PrevisualizacionRespuesta | null>(
    null,
  );
  const [pestana, setPestana] = useState<
    "validas" | "no_registradas" | "otro_cliente" | "inactivas"
  >("validas");
  const [cargando, setCargando] = useState(false);
  const [confirmando, setConfirmando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mensaje, setMensaje] = useState<string | null>(null);

  useEffect(() => {
    getClientes()
      .then((data) => {
        setClientes(data);
        if (data.length > 0) {
          setIdCliente(String(data[0].id_cliente));
        }
      })
      .catch(() => {});
  }, []);

  async function handlePrevisualizar(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMensaje(null);

    if (!idCliente) {
      setError("Selecciona un cliente antes de previsualizar.");
      return;
    }
    if (!archivo) {
      setError("Selecciona un archivo .csv del PDT.");
      return;
    }

    setCargando(true);
    try {
      const data = await previsualizarOperacion(
        archivo,
        Number(idCliente),
        etapa,
      );
      setPreview(data);
      setPestana("validas");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Error al procesar el archivo.",
      );
      setPreview(null);
    } finally {
      setCargando(false);
    }
  }

  async function handleConfirmar() {
    if (!preview || preview.prendas_validas.length === 0 || !idCliente) return;

    setConfirmando(true);
    setError(null);
    try {
      const creada = await confirmarOperacion({
        id_cliente: Number(idCliente),
        etapa,
        observaciones,
        items: preview.prendas_validas.map((p) => ({
          id_prenda: p.id_prenda,
          fecha_hora_lectura: p.fecha_hora_lectura,
        })),
      });
      setMensaje(
        `Operación confirmada. Abriendo guía G-${String(creada.id_operacion).padStart(6, "0")}...`,
      );
      navigate(`/operaciones/${creada.id_operacion}/guia`);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No se pudo confirmar la operación.",
      );
    } finally {
      setConfirmando(false);
    }
  }

  return (
    <section>
      <div className="page-header">
        <div>
          <h1 className="page-title">Operaciones</h1>
          <p className="page-subtitle">
            Importación de lecturas RFID desde archivo PDT y registro por etapa.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => {
            setMostrarImportador((prev) => !prev);
            setError(null);
          }}
        >
          <i className="fa-solid fa-upload" />
          <span>Importar archivo del PDT</span>
        </button>
      </div>

      {error && <div className="alert-error">{error}</div>}
      {mensaje && <div className="alert-success">{mensaje}</div>}

      {mostrarImportador && (
        <div className="card">
          <h2 style={{ fontSize: "1.1rem", marginBottom: "14px" }}>
            Nueva operación desde archivo PDT
          </h2>

          <form onSubmit={handlePrevisualizar}>
            <div className="form-grid">
              <div className="form-group">
                <label htmlFor="op-cliente">Cliente</label>
                <select
                  id="op-cliente"
                  className="select"
                  value={idCliente}
                  onChange={(e) => setIdCliente(e.target.value)}
                >
                  <option value="">Selecciona un cliente</option>
                  {clientes.map((c) => (
                    <option key={c.id_cliente} value={c.id_cliente}>
                      {c.nombre_cliente}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="op-etapa">Etapa</label>
                <select
                  id="op-etapa"
                  className="select"
                  value={etapa}
                  onChange={(e) => setEtapa(e.target.value as EtapaOperacion)}
                >
                  <option value="retiro">Retiro</option>
                  <option value="recepcion">Recepción en lavandería</option>
                  <option value="despacho">Despacho</option>
                  <option value="entrega">Entrega</option>
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="op-archivo">Archivo del PDT (.csv)</label>
                <input
                  id="op-archivo"
                  type="file"
                  accept=".csv,.txt"
                  className="input"
                  onChange={(e) => setArchivo(e.target.files?.[0] || null)}
                />
              </div>

              <div className="form-group">
                <label htmlFor="op-obs">Observaciones (opcional)</label>
                <input
                  id="op-obs"
                  type="text"
                  className="input"
                  placeholder="Ej. Lote de mañana"
                  value={observaciones}
                  onChange={(e) => setObservaciones(e.target.value)}
                />
              </div>
            </div>

            <div style={{ marginTop: "14px", display: "flex", gap: "10px" }}>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={cargando}
              >
                <i className="fa-solid fa-magnifying-glass-chart" />
                <span>
                  {cargando ? "Procesando..." : "Previsualizar lecturas"}
                </span>
              </button>
            </div>
          </form>

          {preview && (
            <div style={{ marginTop: "22px" }}>
              <div className="summary-chips">
                <span className="summary-chip"><strong>Lecturas únicas:</strong> {preview.resumen.total_leidos_unicos}</span>
                <span className="summary-chip"><strong>Válidas:</strong> {preview.resumen.validas}</span>
                <span className="summary-chip"><strong>No registradas:</strong> {preview.resumen.no_registradas}</span>
                <span className="summary-chip"><strong>Otro cliente:</strong> {preview.resumen.otro_cliente}</span>
                <span className="summary-chip"><strong>Desactivadas:</strong> {preview.resumen.inactivas ?? 0}</span>
              </div>

              <div className="tabs-row">
                <button
                  type="button"
                  className={`tab-btn ${pestana === "validas" ? "active" : ""}`}
                  onClick={() => setPestana("validas")}
                >
                  Válidas ({preview.prendas_validas.length})
                </button>
                <button
                  type="button"
                  className={`tab-btn ${pestana === "no_registradas" ? "active" : ""}`}
                  onClick={() => setPestana("no_registradas")}
                >
                  No registradas ({preview.codigos_no_registrados.length})
                </button>
                <button
                  type="button"
                  className={`tab-btn ${pestana === "otro_cliente" ? "active" : ""}`}
                  onClick={() => setPestana("otro_cliente")}
                >
                  Otro cliente ({preview.prendas_otro_cliente.length})
                </button>
                <button
                  type="button"
                  className={`tab-btn ${pestana === "inactivas" ? "active" : ""}`}
                  onClick={() => setPestana("inactivas")}
                >
                  Desactivadas ({(preview.prendas_inactivas ?? []).length})
                </button>
              </div>

              {pestana === "validas" && (
                <div className="table-wrapper">
                  <table>
                    <thead>
                      <tr>
                        <th>Código RFID</th>
                        <th>Tipo de prenda</th>
                        <th>Fecha/hora lectura</th>
                      </tr>
                    </thead>
                    <tbody>
                      {preview.prendas_validas.length === 0 ? (
                        <tr>
                          <td colSpan={3}>
                            No hay prendas válidas para este cliente.
                          </td>
                        </tr>
                      ) : (
                        preview.prendas_validas.map((p) => (
                          <tr key={p.id_prenda}>
                            <td>
                              <strong>{p.codigo_rfid}</strong>
                            </td>
                            <td>{p.tipo_prenda}</td>
                            <td>{p.fecha_hora_lectura}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              )}

              {pestana === "no_registradas" && (
                <div className="table-wrapper">
                  <table>
                    <thead>
                      <tr>
                        <th>Código RFID desconocido</th>
                        <th>Estado</th>
                      </tr>
                    </thead>
                    <tbody>
                      {preview.codigos_no_registrados.length === 0 ? (
                        <tr>
                          <td colSpan={2}>Sin códigos no registrados.</td>
                        </tr>
                      ) : (
                        preview.codigos_no_registrados.map((code) => (
                          <tr key={code}>
                            <td>
                              <strong>{code}</strong>
                            </td>
                            <td>No existe en el catálogo de prendas</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              )}

              {pestana === "otro_cliente" && (
                <div className="table-wrapper">
                  <table>
                    <thead>
                      <tr>
                        <th>Código RFID</th>
                        <th>Tipo</th>
                        <th>Cliente actual</th>
                      </tr>
                    </thead>
                    <tbody>
                      {preview.prendas_otro_cliente.length === 0 ? (
                        <tr>
                          <td colSpan={3}>
                            Sin discrepancias de otro cliente.
                          </td>
                        </tr>
                      ) : (
                        preview.prendas_otro_cliente.map((item) => (
                          <tr key={item.codigo_rfid}>
                            <td>
                              <strong>{item.codigo_rfid}</strong>
                            </td>
                            <td>{item.tipo_prenda}</td>
                            <td>{item.cliente_actual}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              )}

              {pestana === "inactivas" && (
                <div className="table-wrapper">
                  <table>
                    <thead>
                      <tr>
                        <th>Código RFID</th>
                        <th>Tipo</th>
                        <th>Estado</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(preview.prendas_inactivas ?? []).length === 0 ? (
                        <tr>
                          <td colSpan={3}>Sin prendas desactivadas en este archivo.</td>
                        </tr>
                      ) : (
                        (preview.prendas_inactivas ?? []).map((item) => (
                          <tr key={item.codigo_rfid}>
                            <td><strong>{item.codigo_rfid}</strong></td>
                            <td>{item.tipo_prenda}</td>
                            <td>Desactivada (ignorada en la importación)</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              )}

              <div className="confirm-actions">
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={preview.prendas_validas.length === 0 || confirmando}
                  onClick={handleConfirmar}
                >
                  <i className="fa-solid fa-check" />
                  <span>
                    {confirmando
                      ? "Guardando..."
                      : `Confirmar operación (${ETAPA_LABEL[etapa]})`}
                  </span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      <div className="empty-box">
        Usa <strong>Importar archivo del PDT</strong> para validar lecturas y
        generar una guía, o ve a{" "}
        <Link to="/reportes" className="link-action">
          Reportes
        </Link>{" "}
        para consultar operaciones y guías registradas.
      </div>
    </section>
  );
}
