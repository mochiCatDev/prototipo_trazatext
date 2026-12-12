import { useEffect, useRef, useState } from "react";
import {
  getClientes,
  getGuiaOperacion,
  getReporteCliente,
  getReporteMensual,
} from "../api/client";
import { imprimirGuia } from "../utils/printGuia";
import type {
  Cliente,
  EtapaOperacion,
  GuiaOperacionRespuesta,
  ReporteClienteRespuesta,
  ReporteMensualRespuesta,
} from "../types";

const ETAPA_LABEL: Record<EtapaOperacion, string> = {
  retiro: "Retiro",
  recepcion: "Recepción en lavandería",
  despacho: "Despacho",
  entrega: "Entrega",
};

export function ReportesPage() {
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [modo, setModo] = useState<"cliente" | "mensual">("cliente");

  const [idCliente, setIdCliente] = useState("");
  const [desde, setDesde] = useState("2026-12-01");
  const [hasta, setHasta] = useState("2026-12-31");
  const [mes, setMes] = useState("2026-12");

  const [repCliente, setRepCliente] = useState<ReporteClienteRespuesta | null>(
    null,
  );
  const [repMensual, setRepMensual] = useState<ReporteMensualRespuesta | null>(
    null,
  );
  const [error, setError] = useState<string | null>(null);

  const [guia, setGuia] = useState<GuiaOperacionRespuesta | null>(null);
  const [guiaAbierta, setGuiaAbierta] = useState(false);
  const [cerrandoGuia, setCerrandoGuia] = useState(false);
  const [cargandoGuia, setCargandoGuia] = useState(false);
  const [errorGuia, setErrorGuia] = useState<string | null>(null);
  const closeGuiaTimer = useRef<number | null>(null);

  function imprimirDetalles() {
    if (!guia) return;
    imprimirGuia(guia);
  }

  useEffect(() => {
    getClientes()
      .then((lista) => {
        setClientes(lista);
        if (lista.length > 0) {
          setIdCliente(String(lista[0].id_cliente));
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    return () => {
      if (closeGuiaTimer.current) window.clearTimeout(closeGuiaTimer.current);
    };
  }, []);

  async function consultarCliente(e?: React.FormEvent) {
    if (e) e.preventDefault();
    if (!idCliente) return;
    setError(null);
    try {
      const res = await getReporteCliente({
        id_cliente: Number(idCliente),
        desde: desde || undefined,
        hasta: hasta || undefined,
      });
      setRepCliente(res);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Error al consultar reporte.",
      );
    }
  }

  async function consultarMensual(e?: React.FormEvent) {
    if (e) e.preventDefault();
    if (!idCliente || !mes) return;
    setError(null);
    try {
      const res = await getReporteMensual({
        id_cliente: Number(idCliente),
        mes,
      });
      setRepMensual(res);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Error al consultar reporte mensual.",
      );
    }
  }

  async function abrirGuia(idOperacion: number) {
    setGuiaAbierta(true);
    setCerrandoGuia(false);
    setCargandoGuia(true);
    setErrorGuia(null);
    setGuia(null);
    try {
      const data = await getGuiaOperacion(idOperacion);
      setGuia(data);
    } catch (err) {
      setErrorGuia(err instanceof Error ? err.message : "No se pudo cargar la guía.");
    } finally {
      setCargandoGuia(false);
    }
  }

  function cerrarGuia() {
    if (!guiaAbierta || cerrandoGuia) return;
    setCerrandoGuia(true);
    closeGuiaTimer.current = window.setTimeout(() => {
      setGuiaAbierta(false);
      setCerrandoGuia(false);
      setGuia(null);
      setErrorGuia(null);
      setCargandoGuia(false);
    }, 220);
  }

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && guiaAbierta) cerrarGuia();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [guiaAbierta, cerrandoGuia]);

  return (
    <section>
      <div className="page-header">
        <div>
          <h1 className="page-title">Reportes</h1>
          <p className="page-subtitle">
            Consulta operaciones por cliente y revisa el volumen mensual en
            recepción.
          </p>
        </div>
      </div>

      <div className="tabs-row">
        <button
          type="button"
          className={`tab-btn ${modo === "cliente" ? "active" : ""}`}
          onClick={() => setModo("cliente")}
        >
          Operaciones por cliente
        </button>
        <button
          type="button"
          className={`tab-btn ${modo === "mensual" ? "active" : ""}`}
          onClick={() => setModo("mensual")}
        >
          Reporte mensual
        </button>
      </div>

      {error && <div className="alert-error">{error}</div>}

      {modo === "cliente" ? (
        <>
          <form onSubmit={consultarCliente} className="card">
            <div className="form-grid">
              <div className="form-group">
                <label htmlFor="rep-cli">Cliente</label>
                <select
                  id="rep-cli"
                  className="select"
                  value={idCliente}
                  onChange={(e) => setIdCliente(e.target.value)}
                >
                  {clientes.map((c) => (
                    <option key={c.id_cliente} value={c.id_cliente}>
                      {c.nombre_cliente}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label htmlFor="rep-desde">Desde</label>
                <input
                  id="rep-desde"
                  type="date"
                  className="input"
                  value={desde}
                  onChange={(e) => setDesde(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label htmlFor="rep-hasta">Hasta</label>
                <input
                  id="rep-hasta"
                  type="date"
                  className="input"
                  value={hasta}
                  onChange={(e) => setHasta(e.target.value)}
                />
              </div>
              <div
                className="form-group"
                style={{ justifyContent: "flex-end" }}
              >
                <button type="submit" className="btn btn-primary">
                  Consultar
                </button>
              </div>
            </div>
          </form>

          {repCliente && (
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Guía</th>
                    <th>Fecha</th>
                    <th>Etapa</th>
                    <th>Prendas</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {repCliente.operaciones.length === 0 ? (
                    <tr>
                      <td colSpan={5}>
                        No hay operaciones en el período seleccionado.
                      </td>
                    </tr>
                  ) : (
                    repCliente.operaciones.map((op) => (
                      <tr key={op.id_operacion}>
                        <td>
                          <strong>
                            G-{String(op.id_operacion).padStart(6, "0")}
                          </strong>
                        </td>
                        <td>{op.fecha_hora}</td>
                        <td>
                          <span className={`badge badge-${op.etapa}`}>
                            {ETAPA_LABEL[op.etapa]}
                          </span>
                        </td>
                        <td>{op.total_prendas}</td>
                        <td>
                          <button
                            type="button"
                            className="btn btn-secondary btn-action btn-icon"
                            onClick={() => void abrirGuia(op.id_operacion)}
                            title="Ver guía"
                            aria-label="Ver guía"
                          >
                            <i className="fa-solid fa-eye" aria-hidden="true" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </>
      ) : (
        <>
          <form onSubmit={consultarMensual} className="card">
            <div className="form-grid">
              <div className="form-group">
                <label htmlFor="men-cli">Cliente</label>
                <select
                  id="men-cli"
                  className="select"
                  value={idCliente}
                  onChange={(e) => setIdCliente(e.target.value)}
                >
                  {clientes.map((c) => (
                    <option key={c.id_cliente} value={c.id_cliente}>
                      {c.nombre_cliente}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label htmlFor="men-mes">Mes (YYYY-MM)</label>
                <input
                  id="men-mes"
                  type="month"
                  className="input"
                  value={mes}
                  onChange={(e) => setMes(e.target.value)}
                />
              </div>
              <div
                className="form-group"
                style={{ justifyContent: "flex-end" }}
              >
                <button type="submit" className="btn btn-primary">
                  Generar reporte
                </button>
              </div>
            </div>
          </form>

          {repMensual && (
            <div className="card">
              <p style={{ marginBottom: "12px" }}>
                <strong>
                  Total prendas procesadas (Recepción en lavandería):
                </strong>{" "}
                {repMensual.total_prendas_procesadas}
              </p>
              <div className="table-wrapper">
                <table>
                  <thead>
                    <tr>
                      <th>Tipo de prenda</th>
                      <th>Cantidad</th>
                    </tr>
                  </thead>
                  <tbody>
                    {repMensual.desglose_por_tipo.length === 0 ? (
                      <tr>
                        <td colSpan={2}>
                          Sin prendas contabilizadas en recepción para este mes.
                        </td>
                      </tr>
                    ) : (
                      repMensual.desglose_por_tipo.map((fila) => (
                        <tr key={fila.tipo_prenda}>
                          <td>{fila.tipo_prenda}</td>
                          <td>
                            <strong>{fila.cantidad}</strong>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {guiaAbierta && (
        <div
          className={`modal-overlay ${cerrandoGuia ? "is-closing" : "is-open"}`}
          onMouseDown={(e) => e.target === e.currentTarget && cerrarGuia()}
        >
          <div
            className={`modal-panel modal-panel-wide ${cerrandoGuia ? "is-closing" : "is-open"}`}
            role="dialog"
            aria-modal="true"
            aria-label={guia ? `Guía ${guia.numero_guia}` : "Guía de operación"}
          >
            <div className="modal-header">
              <div>
                <h2 className="modal-title">
                  {guia ? `Guía ${guia.numero_guia}` : "Guía de operación"}
                </h2>
                <p className="page-subtitle" style={{ margin: 0 }}>
                  Detalle operativo de la operación confirmada.
                </p>
              </div>
              <button type="button" className="modal-close" onClick={cerrarGuia} aria-label="Cerrar">
                <i className="fa-solid fa-xmark" />
              </button>
            </div>

            <div className="modal-body print-area">
              {cargandoGuia && <div className="empty-box">Cargando guía de operación...</div>}
              {errorGuia && <div className="alert-error">{errorGuia}</div>}

              {guia && !cargandoGuia && (
                <>
                  <div className="card" style={{ marginBottom: "16px" }}>
                    <div className="form-grid">
                      <div>
                        <div className="page-subtitle">Número de guía</div>
                        <strong>{guia.numero_guia}</strong>
                      </div>
                      <div>
                        <div className="page-subtitle">Cliente</div>
                        <strong>{guia.operacion.nombre_cliente}</strong>
                      </div>
                      <div>
                        <div className="page-subtitle">Etapa</div>
                        <span className={`badge badge-${guia.operacion.etapa}`}>
                          {ETAPA_LABEL[guia.operacion.etapa]}
                        </span>
                      </div>
                      <div>
                        <div className="page-subtitle">Fecha y hora</div>
                        <strong>{guia.operacion.fecha_hora}</strong>
                      </div>
                      <div>
                        <div className="page-subtitle">Total de prendas</div>
                        <strong>{guia.total_prendas}</strong>
                      </div>
                    </div>
                  </div>

                  <div className="table-wrapper">
                    <table>
                      <thead>
                        <tr>
                          <th>#</th>
                          <th>Código RFID</th>
                          <th>Tipo de prenda</th>
                          <th>Hora de lectura</th>
                        </tr>
                      </thead>
                      <tbody>
                        {guia.prendas.map((p, index) => (
                          <tr key={`${p.id_prenda}-${index}`}>
                            <td>{index + 1}</td>
                            <td><strong>{p.codigo_rfid}</strong></td>
                            <td>{p.tipo_prenda}</td>
                            <td>{p.fecha_hora_lectura}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </div>

            {guia && !cargandoGuia && (
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={imprimirDetalles}>
                  <i className="fa-solid fa-print" />
                  <span>Imprimir / PDF</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
