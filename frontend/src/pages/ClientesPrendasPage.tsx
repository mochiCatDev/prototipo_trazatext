import { useEffect, useState } from "react";
import {
  cambiarEstadoPrenda,
  crearCliente,
  crearPrenda,
  eliminarPrenda,
  getClientes,
  getPrendas,
} from "../api/client";
import type { Cliente, Prenda } from "../types";

export function ClientesPrendasPage() {
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [busqueda, setBusqueda] = useState("");
  const [clienteSeleccionado, setClienteSeleccionado] =
    useState<Cliente | null>(null);
  const [prendas, setPrendas] = useState<Prenda[]>([]);

  const [mostrarFormCliente, setMostrarFormCliente] = useState(false);
  const [nombreCliente, setNombreCliente] = useState("");
  const [telefono, setTelefono] = useState("");
  const [direccion, setDireccion] = useState("");

  const [codigoRfid, setCodigoRfid] = useState("");
  const [tipoPrenda, setTipoPrenda] = useState("");
  const [descripcion, setDescripcion] = useState("");

  const [error, setError] = useState<string | null>(null);
  const [exito, setExito] = useState<string | null>(null);

  async function cargarClientes(filtro = "") {
    try {
      const lista = await getClientes(filtro);
      setClientes(lista);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Error al cargar clientes.",
      );
    }
  }

  async function cargarPrendasCliente(idCliente: number) {
    try {
      const lista = await getPrendas(idCliente);
      setPrendas(lista);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al cargar prendas.");
    }
  }

  useEffect(() => {
    cargarClientes();
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      cargarClientes(busqueda);
    }, 200);
    return () => clearTimeout(timer);
  }, [busqueda]);

  function seleccionarCliente(c: Cliente) {
    setClienteSeleccionado(c);
    setError(null);
    setExito(null);
    cargarPrendasCliente(c.id_cliente);
  }

  async function handleCrearCliente(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setExito(null);
    try {
      const creado = await crearCliente({
        nombre_cliente: nombreCliente,
        telefono,
        direccion,
      });
      setNombreCliente("");
      setTelefono("");
      setDireccion("");
      setMostrarFormCliente(false);
      setExito(`Cliente "${creado.nombre_cliente}" registrado.`);
      await cargarClientes(busqueda);
      seleccionarCliente(creado);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al crear cliente.");
    }
  }

  async function handleCrearPrenda(e: React.FormEvent) {
    e.preventDefault();
    if (!clienteSeleccionado) return;
    setError(null);
    setExito(null);
    try {
      await crearPrenda({
        codigo_rfid: codigoRfid,
        tipo_prenda: tipoPrenda,
        descripcion,
        id_cliente: clienteSeleccionado.id_cliente,
      });
      setCodigoRfid("");
      setTipoPrenda("");
      setDescripcion("");
      setExito("Prenda registrada correctamente.");
      await cargarPrendasCliente(clienteSeleccionado.id_cliente);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Error al registrar prenda.",
      );
    }
  }

  async function handleToggleEstado(prenda: Prenda) {
    if (!clienteSeleccionado) return;
    setError(null);
    setExito(null);
    try {
      await cambiarEstadoPrenda(prenda.id_prenda, prenda.activa !== 1);
      setExito(`Estado de ${prenda.codigo_rfid} actualizado.`);
      await cargarPrendasCliente(clienteSeleccionado.id_cliente);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "No se pudo cambiar el estado.",
      );
    }
  }

  async function handleEliminarPrenda(idPrenda: number) {
    if (!clienteSeleccionado) return;
    setError(null);
    setExito(null);
    try {
      await eliminarPrenda(idPrenda);
      setExito("Prenda eliminada.");
      await cargarPrendasCliente(clienteSeleccionado.id_cliente);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "No se pudo eliminar la prenda.",
      );
    }
  }

  return (
    <section>
      <div className="page-header">
        <div>
          <h1 className="page-title">Clientes y prendas</h1>
          <p className="page-subtitle">
            Busca un cliente para ver o registrar sus prendas.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => {
            setMostrarFormCliente((prev) => !prev);
            setError(null);
          }}
        >
          <i className="fa-solid fa-plus" />
          <span>Nuevo cliente</span>
        </button>
      </div>

      {error && <div className="alert-error">{error}</div>}
      {exito && <div className="alert-success">{exito}</div>}

      {mostrarFormCliente && (
        <form onSubmit={handleCrearCliente} className="card">
          <h2 style={{ fontSize: "1.05rem", marginBottom: "12px" }}>
            Registrar cliente
          </h2>
          <div className="form-grid">
            <div className="form-group">
              <label htmlFor="cli-nombre">Nombre o razón social</label>
              <input
                id="cli-nombre"
                type="text"
                className="input"
                value={nombreCliente}
                onChange={(e) => setNombreCliente(e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label htmlFor="cli-tel">Teléfono</label>
              <input
                id="cli-tel"
                type="text"
                className="input"
                value={telefono}
                onChange={(e) => setTelefono(e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label htmlFor="cli-dir">Dirección</label>
              <input
                id="cli-dir"
                type="text"
                className="input"
                value={direccion}
                onChange={(e) => setDireccion(e.target.value)}
              />
            </div>
          </div>
          <div style={{ marginTop: "14px" }}>
            <button type="submit" className="btn btn-primary">
              Guardar cliente
            </button>
          </div>
        </form>
      )}

      <div className="card" style={{ padding: "12px", marginBottom: "16px" }}>
        <input
          type="text"
          className="input"
          placeholder="Buscar por nombre o teléfono"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
        />
      </div>

      {clientes.length > 0 && (
        <div className="cliente-list">
          {clientes.map((c) => (
            <button
              key={c.id_cliente}
              type="button"
              className={`cliente-row ${
                clienteSeleccionado?.id_cliente === c.id_cliente
                  ? "selected"
                  : ""
              }`}
              onClick={() => seleccionarCliente(c)}
            >
              <div>
                <div style={{ fontWeight: 600 }}>{c.nombre_cliente}</div>
                <div className="page-subtitle">
                  {c.telefono}
                  {c.direccion ? ` · ${c.direccion}` : ""}
                </div>
              </div>
              <i
                className="fa-solid fa-chevron-right"
                style={{ color: "var(--text-muted)" }}
              />
            </button>
          ))}
        </div>
      )}

      {!clienteSeleccionado ? (
        <div className="empty-box">
          Selecciona un cliente para ver sus prendas.
        </div>
      ) : (
        <div className="card">
          <h2 style={{ fontSize: "1.1rem", marginBottom: "14px" }}>
            Prendas de {clienteSeleccionado.nombre_cliente}
          </h2>

          <form
            onSubmit={handleCrearPrenda}
            className="form-grid"
            style={{ marginBottom: "18px" }}
          >
            <div className="form-group">
              <label htmlFor="pr-rfid">Código RFID único</label>
              <input
                id="pr-rfid"
                type="text"
                className="input"
                placeholder="Ej. RFID-000145"
                value={codigoRfid}
                onChange={(e) => setCodigoRfid(e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label htmlFor="pr-tipo">Tipo de prenda</label>
              <input
                id="pr-tipo"
                type="text"
                className="input"
                placeholder="Ej. Camisa, Sábana"
                value={tipoPrenda}
                onChange={(e) => setTipoPrenda(e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label htmlFor="pr-desc">Descripción</label>
              <input
                id="pr-desc"
                type="text"
                className="input"
                value={descripcion}
                onChange={(e) => setDescripcion(e.target.value)}
              />
            </div>
            <div className="form-group" style={{ justifyContent: "flex-end" }}>
              <button type="submit" className="btn btn-primary">
                <i className="fa-solid fa-tag" />
                <span>Registrar prenda</span>
              </button>
            </div>
          </form>

          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Código RFID</th>
                  <th>Tipo</th>
                  <th>Descripción</th>
                  <th>Estado</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {prendas.length === 0 ? (
                  <tr>
                    <td colSpan={5}>
                      Este cliente aún no tiene prendas registradas.
                    </td>
                  </tr>
                ) : (
                  prendas.map((p) => (
                    <tr key={p.id_prenda}>
                      <td>
                        <strong>{p.codigo_rfid}</strong>
                      </td>
                      <td>{p.tipo_prenda}</td>
                      <td>{p.descripcion || "—"}</td>
                      <td>
                        <span
                          className={`badge ${
                            p.activa === 1 ? "badge-entrega" : "badge-despacho"
                          }`}
                        >
                          {p.activa === 1 ? "Activa" : "Inactiva"}
                        </span>
                      </td>
                      <td>
                        <div className="table-actions">
                          <button
                            type="button"
                            className="btn btn-secondary"
                            onClick={() => handleToggleEstado(p)}
                          >
                            {p.activa === 1 ? "Desactivar" : "Activar"}
                          </button>
                          <button
                            type="button"
                            className="btn btn-secondary"
                            onClick={() => handleEliminarPrenda(p.id_prenda)}
                          >
                          Eliminar
                        </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
