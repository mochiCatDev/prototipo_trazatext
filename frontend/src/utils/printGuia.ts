import type { EtapaOperacion, GuiaOperacionRespuesta } from "../types";

const ETAPA_LABEL: Record<EtapaOperacion, string> = {
  retiro: "Retiro",
  recepcion: "Recepción en lavandería",
  despacho: "Despacho",
  entrega: "Entrega",
};

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function imprimirGuia(guia: GuiaOperacionRespuesta): void {
  const filas = guia.prendas
    .map(
      (p, index) => `
        <tr>
          <td>${index + 1}</td>
          <td><strong>${escapeHtml(p.codigo_rfid)}</strong></td>
          <td>${escapeHtml(p.tipo_prenda)}</td>
          <td>${escapeHtml(p.fecha_hora_lectura)}</td>
        </tr>`,
    )
    .join("");

  const html = `<!doctype html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Guía ${escapeHtml(guia.numero_guia)}</title>
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; padding: 24px; font-family: Arial, Helvetica, sans-serif; color: #0f172a; background: #fff; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; margin-bottom: 20px; padding-bottom: 14px; border-bottom: 2px solid #e2e8f0; }
    .title { margin: 0; font-size: 24px; }
    .subtitle { margin: 4px 0 0; color: #475569; font-size: 13px; }
    .meta { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px 20px; margin-bottom: 20px; }
    .meta-item .label { display: block; font-size: 12px; color: #64748b; margin-bottom: 2px; }
    .meta-item .value { font-size: 14px; font-weight: 600; }
    .badge { display: inline-block; padding: 3px 10px; border-radius: 999px; font-size: 12px; font-weight: 700; background: #e2e8f0; color: #0f172a; }
    table { width: 100%; border-collapse: collapse; font-size: 13px; }
    th, td { text-align: left; padding: 10px 0; border-bottom: 1px solid #e2e8f0; vertical-align: top; }
    th { font-size: 12px; color: #64748b; }
    th:not(:last-child), td:not(:last-child) { padding-right: 20px; }
    th:first-child, td:first-child { padding-left: 4px; width: 48px; }
    .footer { margin-top: 18px; font-size: 11px; color: #64748b; }
    @media print {
      body { padding: 0; }
      @page { margin: 14mm; }
    }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <h1 class="title">Guía ${escapeHtml(guia.numero_guia)}</h1>
      <p class="subtitle">Detalle operativo de la operación confirmada</p>
    </div>
  </div>

  <div class="meta">
    <div class="meta-item">
      <span class="label">Número de guía</span>
      <span class="value">${escapeHtml(guia.numero_guia)}</span>
    </div>
    <div class="meta-item">
      <span class="label">Cliente</span>
      <span class="value">${escapeHtml(guia.operacion.nombre_cliente)}</span>
    </div>
    <div class="meta-item">
      <span class="label">Etapa</span>
      <span class="value"><span class="badge">${escapeHtml(ETAPA_LABEL[guia.operacion.etapa])}</span></span>
    </div>
    <div class="meta-item">
      <span class="label">Fecha y hora</span>
      <span class="value">${escapeHtml(guia.operacion.fecha_hora)}</span>
    </div>
    <div class="meta-item">
      <span class="label">Total de prendas</span>
      <span class="value">${guia.total_prendas}</span>
    </div>
  </div>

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
      ${filas}
    </tbody>
  </table>

  <div class="footer">TrazaTex</div>
</body>
</html>`;

  const iframe = document.createElement("iframe");
  iframe.style.position = "fixed";
  iframe.style.right = "0";
  iframe.style.bottom = "0";
  iframe.style.width = "0";
  iframe.style.height = "0";
  iframe.style.border = "0";
  iframe.style.visibility = "hidden";
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document;
  if (!doc || !iframe.contentWindow) {
    document.body.removeChild(iframe);
    return;
  }

  doc.open();
  doc.write(html);
  doc.close();

  const limpiar = () => {
    window.setTimeout(() => {
      if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
    }, 300);
  };

  iframe.contentWindow.onafterprint = limpiar;
  window.setTimeout(() => {
    iframe.contentWindow?.focus();
    iframe.contentWindow?.print();
    limpiar();
  }, 250);
}
