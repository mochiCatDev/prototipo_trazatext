function obtenerFechaHoraActual() {
  const ahora = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  const fecha = `${ahora.getFullYear()}-${pad(ahora.getMonth() + 1)}-${pad(ahora.getDate())}`;
  const hora = `${pad(ahora.getHours())}:${pad(ahora.getMinutes())}:${pad(ahora.getSeconds())}`;
  return { fecha, hora, completa: `${fecha} ${hora}` };
}

function parsearArchivoPDT(buffer) {
  if (!buffer || buffer.length === 0) {
    throw new Error("El archivo importado está vacío.");
  }

  const contenido = buffer
    .toString("utf-8")
    .replace(/^\uFEFF/, "")
    .trim();
  if (!contenido) {
    throw new Error("El archivo no contiene datos legibles.");
  }

  const lineas = contenido
    .split(/\r?\n/)
    .map((linea) => linea.trim())
    .filter((linea) => linea.length > 0);

  if (lineas.length < 2) {
    throw new Error(
      "El archivo debe incluir la fila de encabezados y al menos una lectura RFID.",
    );
  }

  const delimitador = lineas[0].includes(";") ? ";" : ",";
  const encabezados = lineas[0]
    .split(delimitador)
    .map((col) => col.trim().toLowerCase());

  const idxRfid = encabezados.indexOf("codigo_rfid");
  const idxFecha = encabezados.indexOf("fecha_lectura");
  const idxHora = encabezados.indexOf("hora_lectura");

  if (idxRfid === -1) {
    throw new Error(
      'Formato inválido: falta la columna obligatoria "codigo_rfid" en el encabezado.',
    );
  }

  const lecturasUnicas = new Map();
  const ahora = obtenerFechaHoraActual();

  for (let i = 1; i < lineas.length; i++) {
    const columnas = lineas[i].split(delimitador).map((c) => c.trim());
    const codigoRaw = columnas[idxRfid];

    if (!codigoRaw) {
      continue;
    }

    const codigoNormalizado = codigoRaw.toUpperCase();

    if (lecturasUnicas.has(codigoNormalizado)) {
      continue;
    }

    const fecha =
      idxFecha !== -1 && columnas[idxFecha] ? columnas[idxFecha] : ahora.fecha;
    const hora =
      idxHora !== -1 && columnas[idxHora] ? columnas[idxHora] : ahora.hora;

    lecturasUnicas.set(codigoNormalizado, {
      codigo_rfid: codigoNormalizado,
      fecha_hora_lectura: `${fecha} ${hora}`,
    });
  }

  if (lecturasUnicas.size === 0) {
    throw new Error(
      "No se encontraron códigos RFID válidos dentro del archivo.",
    );
  }

  return Array.from(lecturasUnicas.values());
}

module.exports = {
  parsearArchivoPDT,
  obtenerFechaHoraActual,
};
