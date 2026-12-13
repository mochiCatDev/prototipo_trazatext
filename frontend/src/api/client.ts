import type {
  Cliente,
  EtapaOperacion,
  GuiaOperacionRespuesta,
  HistorialGeneralRespuesta,
  HistorialPrendaRespuesta,
  OperacionResumen,
  Prenda,
  PrevisualizacionRespuesta,
  ReporteClienteRespuesta,
  ReporteMensualRespuesta,
} from "../types";

const API_BASE = "http://localhost:3001/api";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, init);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Error HTTP ${res.status}`);
  }
  return data as T;
}

export async function checkBackendHealth(): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE}/health`);
    return res.ok;
  } catch {
    return false;
  }
}

export function getClientes(q = ""): Promise<Cliente[]> {
  const query = q.trim() ? `?q=${encodeURIComponent(q.trim())}` : "";
  return request<Cliente[]>(`/clientes${query}`);
}

export function crearCliente(payload: {
  nombre_cliente: string;
  telefono: string;
  direccion?: string;
}): Promise<Cliente> {
  return request<Cliente>("/clientes", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export function actualizarCliente(
  id: number,
  payload: {
    nombre_cliente: string;
    telefono: string;
    direccion?: string;
    activo?: number;
  },
): Promise<Cliente> {
  return request<Cliente>(`/clientes/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export function eliminarCliente(id: number): Promise<{ mensaje: string }> {
  return request<{ mensaje: string }>(`/clientes/${id}`, {
    method: "DELETE",
  });
}

export function getPrendas(idCliente?: number): Promise<Prenda[]> {
  const query = idCliente ? `?id_cliente=${idCliente}` : "";
  return request<Prenda[]>(`/prendas${query}`);
}

export function crearPrenda(payload: {
  codigo_rfid: string;
  tipo_prenda: string;
  descripcion?: string;
  id_cliente: number;
}): Promise<Prenda> {
  return request<Prenda>("/prendas", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export function getHistorialPrenda(
  codigoRfid: string,
): Promise<HistorialPrendaRespuesta> {
  return request<HistorialPrendaRespuesta>(
    `/prendas/${encodeURIComponent(codigoRfid.trim().toUpperCase())}/historial`,
  );
}

export function getHistorialGeneral(
  page = 1,
  limit = 10,
): Promise<HistorialGeneralRespuesta> {
  const sp = new URLSearchParams({ page: String(page), limit: String(limit) });
  return request<HistorialGeneralRespuesta>(`/prendas/historial?${sp.toString()}`);
}

export function previsualizarOperacion(
  archivo: File,
  idCliente: number,
  etapa: EtapaOperacion,
): Promise<PrevisualizacionRespuesta> {
  const formData = new FormData();
  formData.append("archivo", archivo);
  formData.append("id_cliente", String(idCliente));
  formData.append("etapa", etapa);

  return request<PrevisualizacionRespuesta>("/operaciones/previsualizar", {
    method: "POST",
    body: formData,
  });
}

export function confirmarOperacion(payload: {
  id_cliente: number;
  etapa: EtapaOperacion;
  observaciones?: string;
  items: { id_prenda: number; fecha_hora_lectura: string }[];
}): Promise<OperacionResumen> {
  return request<OperacionResumen>("/operaciones/confirmar", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export function getGuiaOperacion(
  idOperacion: number,
): Promise<GuiaOperacionRespuesta> {
  return request<GuiaOperacionRespuesta>(`/operaciones/${idOperacion}/guia`);
}

export function getReporteCliente(params: {
  id_cliente: number;
  desde?: string;
  hasta?: string;
}): Promise<ReporteClienteRespuesta> {
  const sp = new URLSearchParams({ id_cliente: String(params.id_cliente) });
  if (params.desde) sp.set("desde", params.desde);
  if (params.hasta) sp.set("hasta", params.hasta);
  return request<ReporteClienteRespuesta>(`/reportes/cliente?${sp.toString()}`);
}

export function getReporteMensual(params: {
  id_cliente: number;
  mes: string;
}): Promise<ReporteMensualRespuesta> {
  const sp = new URLSearchParams({
    id_cliente: String(params.id_cliente),
    mes: params.mes,
  });
  return request<ReporteMensualRespuesta>(`/reportes/mensual?${sp.toString()}`);
}

export function cambiarEstadoPrenda(
  id: number,
  activa: boolean,
): Promise<Prenda> {
  return request<Prenda>(`/prendas/${id}/estado`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ activa }),
  });
}

export function eliminarPrenda(id: number): Promise<{ mensaje: string }> {
  return request<{ mensaje: string }>(`/prendas/${id}`, {
    method: "DELETE",
  });
}

export function eliminarPrendasDeCliente(
  idCliente: number,
): Promise<{ mensaje: string; eliminadas?: number; bloqueadas?: number }> {
  return request<{ mensaje: string; eliminadas?: number; bloqueadas?: number }>(
    `/prendas/cliente/${idCliente}`,
    { method: "DELETE" },
  );
}

export function eliminarMovimientoHistorial(
  idMovimiento: number,
): Promise<{ mensaje: string }> {
  return request<{ mensaje: string }>(`/prendas/historial/${idMovimiento}`, {
    method: "DELETE",
  });
}

export function limpiarHistorial(): Promise<{ mensaje: string }> {
  return request<{ mensaje: string }>(`/prendas/historial`, {
    method: "DELETE",
  });
}
