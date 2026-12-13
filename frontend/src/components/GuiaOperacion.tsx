import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getGuiaOperacion } from "../api/client";
import type { EtapaOperacion, GuiaOperacionRespuesta } from "../types";
import { imprimirGuia } from "../utils/printGuia";

const ETAPA_LABEL: Record<EtapaOperacion, string> = {
  retiro: "Retiro",
  recepcion: "Recepción en lavandería",
  despacho: "Despacho",
  entrega: "Entrega",
};

export function GuiaOperacionPage() {
  const { id } = useParams();
  const [guia, setGuia] = useState<GuiaOperacionRespuesta | null>(null);
  const [error, setError] = useState<string | null>(null);

  function imprimirDetalles() {
    if (!guia) return;
    imprimirGuia(guia);
  }

  useEffect(() => {
    if (!id) return;
    getGuiaOperacion(Number(id))
      .then(setGuia)
      .catch((err) =>
        setError(
          err instanceof Error ? err.message : "No se pudo cargar la guía.",
        ),
      );
  }, [id]);

  if (error) {
    return <div className="alert-error">{error}</div>;
  }

  if (!guia) {
    return <div className="empty-box">Cargando guía de operación...</div>;
  }

  return (
    <section>
      <div className="page-header no-print">
        <div>
          <h1 className="page-title">Guía {guia.numero_guia}</h1>
          <p className="page-subtitle">
            Detalle operativo de la operación confirmada.
          </p>
        </div>
        <div style={{ display: "flex", gap: "10px" }}>
          <Link to="/operaciones" className="btn btn-secondary">
            Volver
          </Link>
          <button
            type="button"
            className="btn btn-primary"
            onClick={imprimirDetalles}
          >
            <i className="fa-solid fa-print" />
            <span>Imprimir / PDF</span>
          </button>
        </div>
      </div>

      <div className="print-area">
      <div className="card">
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
                <td>
                  <strong>{p.codigo_rfid}</strong>
                </td>
                <td>{p.tipo_prenda}</td>
                <td>{p.fecha_hora_lectura}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      </div>
    </section>
  );
}
