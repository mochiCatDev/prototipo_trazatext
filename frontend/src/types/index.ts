export type EtapaOperacion = "retiro" | "recepcion" | "despacho" | "entrega";

export interface Cliente {
  id_cliente: number;
  nombre_cliente: string;
  telefono: string;
  direccion: string | null;
  activo: number;
  creado_en: string;
}

export interface Prenda {
  id_prenda: number;
  codigo_rfid: string;
  tipo_prenda: string;
  descripcion: string | null;
  id_cliente: number;
  nombre_cliente?: string;
  activa: number;
  creado_en: string;
}

export interface OperacionResumen {
  id_operacion: number;
  id_cliente: number;
  nombre_cliente?: string;
  etapa: EtapaOperacion;
  fecha_hora: string;
  observaciones: string | null;
  total_prendas: number;
}

export interface PrendaValidaPreview {
  id_prenda: number;
  codigo_rfid: string;
  tipo_prenda: string;
  descripcion: string | null;
  fecha_hora_lectura: string;
}

export interface PrendaOtroClientePreview {
  codigo_rfid: string;
  tipo_prenda: string;
  cliente_actual: string;
}

export interface PrendaInactivaPreview {
  codigo_rfid: string;
  tipo_prenda: string;
  cliente_actual: string;
}

export interface PrevisualizacionRespuesta {
  resumen: {
    total_leidos_unicos: number;
    validas: number;
    no_registradas: number;
    otro_cliente: number;
    inactivas?: number;
  };
  prendas_validas: PrendaValidaPreview[];
  codigos_no_registrados: string[];
  prendas_otro_cliente: PrendaOtroClientePreview[];
  prendas_inactivas?: PrendaInactivaPreview[];
}

export interface GuiaOperacionRespuesta {
  numero_guia: string;
  operacion: {
    id_operacion: number;
    etapa: EtapaOperacion;
    fecha_hora: string;
    observaciones: string | null;
    id_cliente: number;
    nombre_cliente: string;
    telefono: string;
    direccion: string | null;
  };
  total_prendas: number;
  prendas: {
    id_prenda: number;
    codigo_rfid: string;
    tipo_prenda: string;
    descripcion: string | null;
    fecha_hora_lectura: string;
  }[];
}

export interface HistorialPrendaRespuesta {
  prenda: Prenda & { telefono_cliente?: string };
  movimientos: {
    id_movimiento: number;
    fecha_hora_lectura: string;
    id_operacion: number;
    etapa: EtapaOperacion;
    fecha_operacion: string;
    observaciones: string | null;
  }[];
}

export interface MovimientoHistorialGeneral {
  id_movimiento: number;
  fecha_hora_lectura: string;
  id_operacion: number;
  etapa: EtapaOperacion;
  fecha_operacion: string;
  observaciones: string | null;
  id_prenda: number;
  codigo_rfid: string;
  tipo_prenda: string;
  id_cliente: number;
  nombre_cliente: string;
}

export interface HistorialGeneralRespuesta {
  movimientos: MovimientoHistorialGeneral[];
  paginacion: {
    page: number;
    limit: number;
    total: number;
    total_pages: number;
    has_prev: boolean;
    has_next: boolean;
  };
}

export interface ReporteClienteRespuesta {
  cliente: Cliente;
  periodo: { desde: string | null; hasta: string | null };
  total_operaciones: number;
  operaciones: OperacionResumen[];
  prendas_registradas: Prenda[];
}

export interface ReporteMensualRespuesta {
  cliente: Cliente;
  mes: string;
  criterio_conteo: string;
  total_prendas_procesadas: number;
  desglose_por_tipo: { tipo_prenda: string; cantidad: number }[];
  operaciones_recepcion: {
    id_operacion: number;
    fecha_hora: string;
    observaciones: string | null;
    cantidad_prendas: number;
  }[];
}
