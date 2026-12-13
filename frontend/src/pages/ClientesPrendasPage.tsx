import { useCallback, useEffect, useRef, useState } from "react";
import {
  cambiarEstadoPrenda,
  crearCliente,
  crearPrenda,
  eliminarCliente,
  eliminarPrenda,
  eliminarPrendasDeCliente,
  getClientes,
  getPrendas,
} from "../api/client";
import type { Cliente, Prenda } from "../types";

type ToastState = { id: number; message: string } | null;

export function ClientesPrendasPage() {
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [busqueda, setBusqueda] = useState("");
  const [clienteSeleccionado, setClienteSeleccionado] =
    useState<Cliente | null>(null);
  const [prendas, setPrendas] = useState<Prenda[]>([]);

  const [mostrarFormCliente, setMostrarFormCliente] = useState(false);
  const [cerrandoFormCliente, setCerrandoFormCliente] = useState(false);
  const [mostrarDetalleCliente, setMostrarDetalleCliente] = useState(false);
  const [cerrandoDetalleCliente, setCerrandoDetalleCliente] = useState(false);

  const [nombreCliente, setNombreCliente] = useState("");
  const [telefono, setTelefono] = useState("");
  const [direccion, setDireccion] = useState("");

  const [codigoRfid, setCodigoRfid] = useState("");
  const [tipoPrenda, setTipoPrenda] = useState("");
  const [descripcion, setDescripcion] = useState("");

  const [error, setError] = useState<string | null>(null);
  const [exito, setExito] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastState>(null);
  const [confirmAction, setConfirmAction] = useState<
    | { type: "delete-prenda"; id: number; label: string }
    | { type: "delete-prendas-cliente"; idCliente: number; nombre: string }
    | { type: "delete-cliente"; idCliente: number; nombre: string }
    | null
  >(null);
  const [confirmClosing, setConfirmClosing] = useState(false);
  const [confirmando, setConfirmando] = useState(false);

  const closeNewTimer = useRef<number | null>(null);
  const closeDetailTimer = useRef<number | null>(null);
  const toastIdRef = useRef(0);

  function showToast(message: string) {
    toastIdRef.current += 1;
    setToast({ id: toastIdRef.current, message });
  }

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => {
      setToast((current) => (current?.id === toast.id ? null : current));
    }, 1500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  async function cargarClientes(filtro = "") {
    try {
      const lista = await getClientes(filtro);
      setClientes(lista);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al cargar clientes.");
    }
  }

  function pedirConfirmacion(action: NonNullable<typeof confirmAction>) {
    setConfirmAction(action);
    setConfirmClosing(false);
  }
  const cerrarConfirmacion = useCallback(() => {
    if (confirmando) return;
    setConfirmClosing(true);
    window.setTimeout(() => { setConfirmAction(null); setConfirmClosing(false); }, 200);
  }, [confirmando]);

  async function cargarPrendasCliente(idCliente: number) {
    try {
      const lista = await getPrendas(idCliente);
      setPrendas(lista);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al cargar prendas.");
    }
  }

  useEffect(() => {
    let activo = true;
    getClientes()
      .then((lista) => {
        if (activo) setClientes(lista);
      })
      .catch((err) => {
        if (activo) {
          setError(err instanceof Error ? err.message : "Error al cargar clientes.");
        }
      });
    return () => {
      activo = false;
    };
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      cargarClientes(busqueda);
    }, 200);
    return () => clearTimeout(timer);
  }, [busqueda]);

  useEffect(() => {
    return () => {
      if (closeNewTimer.current) window.clearTimeout(closeNewTimer.current);
      if (closeDetailTimer.current) window.clearTimeout(closeDetailTimer.current);
    };
  }, []);

  function abrirModalNuevoCliente() {
    setError(null);
    setExito(null);
    setCerrandoFormCliente(false);
    setMostrarFormCliente(true);
  }

  const cerrarModalNuevoCliente = useCallback(() => {
    if (!mostrarFormCliente || cerrandoFormCliente) return;
    setCerrandoFormCliente(true);
    closeNewTimer.current = window.setTimeout(() => {
      setMostrarFormCliente(false);
      setCerrandoFormCliente(false);
    }, 220);
  }, [mostrarFormCliente, cerrandoFormCliente]);

  function abrirModalDetalle(cliente: Cliente) {
    setClienteSeleccionado(cliente);
    setMostrarDetalleCliente(true);
    setCerrandoDetalleCliente(false);
    setError(null);
    setExito(null);
    void cargarPrendasCliente(cliente.id_cliente);
  }

  const cerrarModalDetalle = useCallback(() => {
    if (!mostrarDetalleCliente || cerrandoDetalleCliente) return;
    setCerrandoDetalleCliente(true);
    closeDetailTimer.current = window.setTimeout(() => {
      setMostrarDetalleCliente(false);
      setCerrandoDetalleCliente(false);
      setClienteSeleccionado(null);
      setPrendas([]);
      setCodigoRfid("");
      setTipoPrenda("");
      setDescripcion("");
    }, 220);
  }, [mostrarDetalleCliente, cerrandoDetalleCliente]);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key !== "Escape") return;
      if (confirmAction) { cerrarConfirmacion(); return; }
      if (mostrarFormCliente) cerrarModalNuevoCliente();
      if (mostrarDetalleCliente) cerrarModalDetalle();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mostrarFormCliente, mostrarDetalleCliente, cerrandoFormCliente, cerrandoDetalleCliente, confirmAction, confirmando, cerrarConfirmacion, cerrarModalDetalle, cerrarModalNuevoCliente]);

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
      setCerrandoFormCliente(false);
      setExito(`Cliente "${creado.nombre_cliente}" registrado.`);
      await cargarClientes(busqueda);
      abrirModalDetalle(creado);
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
      setError(err instanceof Error ? err.message : "Error al registrar prenda.");
    }
  }

  async function handleToggleEstado(prenda: Prenda) {
    if (!clienteSeleccionado) return;
    setError(null);
    setExito(null);
    try {
      await cambiarEstadoPrenda(prenda.id_prenda, prenda.activa !== 1);
      showToast("Estado actualizado correctamente.");
      await cargarPrendasCliente(clienteSeleccionado.id_cliente);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo cambiar el estado.");
    }
  }

  async function ejecutarConfirmacion() {
    if (!confirmAction) return;
    setConfirmando(true);
    setError(null);
    setExito(null);
    try {
      if (confirmAction.type === "delete-prenda") {
        if (!clienteSeleccionado) return;
        await eliminarPrenda(confirmAction.id);
        showToast("Prenda eliminada.");
        await cargarPrendasCliente(clienteSeleccionado.id_cliente);
      } else if (confirmAction.type === "delete-prendas-cliente") {
        if (!clienteSeleccionado) return;
        const res = await eliminarPrendasDeCliente(confirmAction.idCliente);
        showToast(res.mensaje || "Prendas eliminadas.");
        await cargarPrendasCliente(clienteSeleccionado.id_cliente);
      } else {
        const res = await eliminarCliente(confirmAction.idCliente);
        showToast(res.mensaje || "Cliente eliminado.");
        await cargarClientes(busqueda);
        if (clienteSeleccionado?.id_cliente === confirmAction.idCliente) {
          cerrarModalDetalle();
        }
      }
      setConfirmClosing(true);
      window.setTimeout(() => { setConfirmAction(null); setConfirmClosing(false); }, 200);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo completar la acción.");
    } finally {
      setConfirmando(false);
    }
  }

  function handleEliminarPrenda(prenda: Prenda) {
    pedirConfirmacion({ type: "delete-prenda", id: prenda.id_prenda, label: prenda.codigo_rfid });
  }

  function handleEliminarPrendasCliente() {
    if (!clienteSeleccionado) return;
    pedirConfirmacion({
      type: "delete-prendas-cliente",
      idCliente: clienteSeleccionado.id_cliente,
      nombre: clienteSeleccionado.nombre_cliente,
    });
  }

  function handleEliminarCliente(cliente: Cliente) {
    pedirConfirmacion({
      type: "delete-cliente",
      idCliente: cliente.id_cliente,
      nombre: cliente.nombre_cliente,
    });
  }

  return (
    <section>
      {toast && (
        <div className="toast-viewport" aria-live="polite" aria-atomic="true">
          <div key={toast.id} className="toast-notice toast-notice--success toast-notice--short" role="status">
            <div className="toast-notice-icon">
              <i className="fa-solid fa-circle-check" aria-hidden="true" />
            </div>
            <div className="toast-notice-body">
              <p className="toast-notice-title">Actualización</p>
              <p className="toast-notice-text">{toast.message}</p>
            </div>
          </div>
        </div>
      )}
      <div className="page-header">
        <div>
          <h1 className="page-title">Clientes y prendas</h1>
          <p className="page-subtitle">
            Busca un cliente para ver o registrar sus prendas.
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={abrirModalNuevoCliente}>
          <i className="fa-solid fa-plus" />
          <span>Nuevo cliente</span>
        </button>
      </div>

      {error && !mostrarFormCliente && !mostrarDetalleCliente && (
        <div className="alert-error">{error}</div>
      )}
      {exito && !mostrarFormCliente && !mostrarDetalleCliente && (
        <div className="alert-success">{exito}</div>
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

      {clientes.length > 0 ? (
        <div className="cliente-list">
          {clientes.map((c) => (
            <button
              key={c.id_cliente}
              type="button"
              className="cliente-row"
              onClick={() => abrirModalDetalle(c)}
            >
              <div>
                <div style={{ fontWeight: 600 }}>{c.nombre_cliente}</div>
                <div className="page-subtitle">
                  {c.telefono}
                  {c.direccion ? ` · ${c.direccion}` : ""}
                </div>
              </div>
              <i className="fa-solid fa-chevron-right" style={{ color: "var(--text-muted)" }} />
            </button>
          ))}
        </div>
      ) : (
        <div className="empty-box">No hay clientes para mostrar.</div>
      )}

      {mostrarFormCliente && (
        <div className={`modal-overlay ${cerrandoFormCliente ? "is-closing" : "is-open"}`} onMouseDown={(e) => e.target === e.currentTarget && cerrarModalNuevoCliente()}>
          <div className={`modal-panel ${cerrandoFormCliente ? "is-closing" : "is-open"}`} role="dialog" aria-modal="true" aria-label="Registrar cliente">
            <div className="modal-header">
              <div>
                <h2 className="modal-title">Registrar cliente</h2>
                <p className="page-subtitle" style={{ margin: 0 }}>Ingresa los datos del nuevo cliente.</p>
              </div>
              <button type="button" className="modal-close" onClick={cerrarModalNuevoCliente} aria-label="Cerrar">
                <i className="fa-solid fa-xmark" />
              </button>
            </div>

            <div className="modal-body">
              {error && <div className="alert-error">{error}</div>}
              <form onSubmit={handleCrearCliente} id="form-nuevo-cliente">
                <div className="form-grid">
                  <div className="form-group">
                    <label htmlFor="cli-nombre">Nombre o razón social</label>
                    <input id="cli-nombre" type="text" className="input" value={nombreCliente} onChange={(e) => setNombreCliente(e.target.value)} required />
                  </div>
                  <div className="form-group">
                    <label htmlFor="cli-tel">Teléfono</label>
                    <input id="cli-tel" type="text" className="input" value={telefono} onChange={(e) => setTelefono(e.target.value)} required />
                  </div>
                  <div className="form-group" style={{ gridColumn: "1 / -1" }}>
                    <label htmlFor="cli-dir">Dirección</label>
                    <input id="cli-dir" type="text" className="input" value={direccion} onChange={(e) => setDireccion(e.target.value)} />
                  </div>
                </div>
              </form>
            </div>

            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={cerrarModalNuevoCliente}>Cancelar</button>
              <button type="submit" form="form-nuevo-cliente" className="btn btn-primary">Guardar cliente</button>
            </div>
          </div>
        </div>
      )}

      {mostrarDetalleCliente && clienteSeleccionado && (
        <div className={`modal-overlay ${cerrandoDetalleCliente ? "is-closing" : "is-open"}`} onMouseDown={(e) => e.target === e.currentTarget && cerrarModalDetalle()}>
          <div className={`modal-panel modal-panel-wide ${cerrandoDetalleCliente ? "is-closing" : "is-open"}`} role="dialog" aria-modal="true" aria-label={`Detalles de ${clienteSeleccionado.nombre_cliente}`}>
            <div className="modal-header">
              <div>
                <h2 className="modal-title">Prendas de {clienteSeleccionado.nombre_cliente}</h2>
                <p className="page-subtitle" style={{ margin: 0 }}>
                  {clienteSeleccionado.telefono}{clienteSeleccionado.direccion ? ` · ${clienteSeleccionado.direccion}` : ""}
                </p>
              </div>
              <button type="button" className="modal-close" onClick={cerrarModalDetalle} aria-label="Cerrar">
                <i className="fa-solid fa-xmark" />
              </button>
            </div>

            <div className="modal-body">
              {error && <div className="alert-error">{error}</div>}
              {exito && <div className="alert-success">{exito}</div>}

              <p className="page-subtitle" style={{ margin: 0, marginBottom: "12px" }}>Gestiona las prendas de este cliente.</p>

              <form onSubmit={handleCrearPrenda} className="form-grid" style={{ marginBottom: "18px" }}>
                <div className="form-group">
                  <label htmlFor="pr-rfid">Código RFID único</label>
                  <input id="pr-rfid" type="text" className="input" placeholder="Ej. RFID-000145" value={codigoRfid} onChange={(e) => setCodigoRfid(e.target.value)} required />
                </div>
                <div className="form-group">
                  <label htmlFor="pr-tipo">Tipo de prenda</label>
                  <input id="pr-tipo" type="text" className="input" placeholder="Ej. Camisa, Sábana" value={tipoPrenda} onChange={(e) => setTipoPrenda(e.target.value)} required />
                </div>
                <div className="form-group">
                  <label htmlFor="pr-desc">Descripción</label>
                  <input id="pr-desc" type="text" className="input" value={descripcion} onChange={(e) => setDescripcion(e.target.value)} />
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
                        <td colSpan={5}>Este cliente aún no tiene prendas registradas.</td>
                      </tr>
                    ) : (
                      prendas.map((p) => (
                        <tr key={p.id_prenda}>
                          <td><strong>{p.codigo_rfid}</strong></td>
                          <td>{p.tipo_prenda}</td>
                          <td>{p.descripcion || "—"}</td>
                          <td>
                            <span className={`badge ${p.activa === 1 ? "badge-entrega" : "badge-despacho"}`}>
                              {p.activa === 1 ? "Activa" : "Inactiva"}
                            </span>
                          </td>
                          <td>
                            <div className="table-actions">
                              <button
                                type="button"
                                className={`btn btn-action btn-icon ${p.activa === 1 ? "btn-warning" : "btn-success"}`}
                                onClick={() => handleToggleEstado(p)}
                                title={p.activa === 1 ? "Desactivar prenda" : "Activar prenda"}
                                aria-label={p.activa === 1 ? "Desactivar prenda" : "Activar prenda"}
                              >
                                <i className={`fa-solid ${p.activa === 1 ? "fa-ban" : "fa-circle-check"}`} aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                className="btn btn-action btn-icon btn-danger"
                                onClick={() => handleEliminarPrenda(p)}
                                title="Eliminar prenda"
                                aria-label="Eliminar prenda"
                              >
                                <i className="fa-solid fa-trash" aria-hidden="true" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", flexWrap: "wrap", marginTop: "12px" }}>
                <button
                  type="button"
                  className="btn btn-danger btn-action"
                  onClick={handleEliminarPrendasCliente}
                  disabled={prendas.length === 0}
                  title="Eliminar prendas del cliente (solo las que no tengan historial)"
                >
                  Eliminar prendas del cliente
                </button>
                <button
                  type="button"
                  className="btn btn-danger btn-action"
                  onClick={() => handleEliminarCliente(clienteSeleccionado)}
                  title="Eliminar cliente (solo si no tiene prendas ni operaciones)"
                >
                  Eliminar cliente
                </button>
              </div>
            </div>

          </div>
        </div>
      )}

      {confirmAction && (
        <div
          className={`modal-overlay ${confirmClosing ? "is-closing" : "is-open"}`}
          onMouseDown={(e) => e.target === e.currentTarget && cerrarConfirmacion()}
        >
          <div className={`modal-panel ${confirmClosing ? "is-closing" : "is-open"}`} role="dialog" aria-modal="true" aria-label="Confirmar eliminación">
            <div className="modal-header">
              <div>
                <h2 className="modal-title">
                  {confirmAction.type === "delete-prenda"
                    ? "Eliminar prenda"
                    : confirmAction.type === "delete-cliente"
                      ? "Eliminar cliente"
                      : "Eliminar prendas del cliente"}
                </h2>
                <p className="page-subtitle" style={{ margin: 0 }}>Esta acción no se puede deshacer.</p>
              </div>
              <button type="button" className="modal-close" onClick={cerrarConfirmacion} aria-label="Cerrar">
                <i className="fa-solid fa-xmark" />
              </button>
            </div>
            <div className="modal-body">
              {error && <div className="alert-error">{error}</div>}
              {confirmAction.type === "delete-prenda" ? (
                <p>¿Seguro que deseas eliminar la prenda <strong>{confirmAction.label}</strong>? Si tiene historial, no se podrá eliminar (puedes desactivarla).</p>
              ) : confirmAction.type === "delete-cliente" ? (
                <p>¿Seguro que deseas eliminar el cliente <strong>{confirmAction.nombre}</strong>? Solo se podrá eliminar si no tiene prendas ni operaciones registradas.</p>
              ) : (
                <p>¿Seguro que deseas eliminar las prendas sin historial de <strong>{confirmAction.nombre}</strong>? Las prendas con historial se conservarán.</p>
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
