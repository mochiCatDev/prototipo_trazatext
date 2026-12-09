import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  getClientes,
  getReporteCliente,
  getReporteMensual,
} from "../api/client";
import type {
  Cliente,
  EtapaOperacion,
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
                          <Link
                            to={`/operaciones/${op.id_operacion}/guia`}
                            className="link-action"
                          >
                            Ver guía
                          </Link>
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
    </section>
  );
}
