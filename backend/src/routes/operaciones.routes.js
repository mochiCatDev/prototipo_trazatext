const express = require("express");
const multer = require("multer");
const router = express.Router();
const { all, get, run } = require("../db/database");
const {
  parsearArchivoPDT,
  obtenerFechaHoraActual,
} = require("../services/csvParser.service");

const ETAPAS_VALIDAS = ["retiro", "recepcion", "despacho", "entrega"];

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
});

router.post("/previsualizar", upload.single("archivo"), async (req, res) => {
  try {
    const { id_cliente, etapa } = req.body;

    if (!req.file) {
      return res
        .status(400)
        .json({
          error: "Debe adjuntar un archivo de lecturas del PDT (.csv).",
        });
    }

    const nombreArchivo = req.file.originalname.toLowerCase();
    if (!nombreArchivo.endsWith(".csv") && !nombreArchivo.endsWith(".txt")) {
      return res.status(400).json({
        error:
          "Formato de archivo no compatible. Solo se permiten archivos .csv o .txt separados por comas.",
      });
    }

    if (!id_cliente) {
      return res
        .status(400)
        .json({
          error: "Debe seleccionar un cliente antes de importar el archivo.",
        });
    }

    if (!etapa || !ETAPAS_VALIDAS.includes(etapa)) {
      return res.status(400).json({
        error:
          "Etapa inválida. Debe seleccionar: retiro, recepcion, despacho o entrega.",
      });
    }

    const cliente = await get("SELECT * FROM clientes WHERE id_cliente = ?", [
      id_cliente,
    ]);
    if (!cliente) {
      return res
        .status(404)
        .json({ error: "El cliente seleccionado no existe." });
    }

    let lecturasUnicas;
    try {
      lecturasUnicas = parsearArchivoPDT(req.file.buffer);
    } catch (parseError) {
      return res.status(400).json({ error: parseError.message });
    }

    const codigos = lecturasUnicas.map((l) => l.codigo_rfid);
    const placeholders = codigos.map(() => "?").join(",");

    const prendasEnBD = await all(
      `SELECT p.id_prenda, p.codigo_rfid, p.tipo_prenda, p.descripcion, p.id_cliente, p.activa, c.nombre_cliente
       FROM prendas p
       INNER JOIN clientes c ON p.id_cliente = c.id_cliente
       WHERE p.codigo_rfid IN (${placeholders})`,
      codigos,
    );

    const mapaPrendas = new Map(prendasEnBD.map((p) => [p.codigo_rfid, p]));
    const idClienteNum = Number(id_cliente);

    const prendas_validas = [];
    const codigos_no_registrados = [];
    const prendas_otro_cliente = [];
    const prendas_inactivas = [];

    for (const lectura of lecturasUnicas) {
      const prenda = mapaPrendas.get(lectura.codigo_rfid);

      if (!prenda) {
        codigos_no_registrados.push(lectura.codigo_rfid);
      } else if (Number(prenda.activa) !== 1) {
        // Prendas desactivadas se ignoran en la importación (se pueden reactivar luego).
        prendas_inactivas.push({
          codigo_rfid: prenda.codigo_rfid,
          tipo_prenda: prenda.tipo_prenda,
          cliente_actual: prenda.nombre_cliente,
        });
      } else if (prenda.id_cliente !== idClienteNum) {
        prendas_otro_cliente.push({
          codigo_rfid: prenda.codigo_rfid,
          tipo_prenda: prenda.tipo_prenda,
          cliente_actual: prenda.nombre_cliente,
        });
      } else {
        prendas_validas.push({
          id_prenda: prenda.id_prenda,
          codigo_rfid: prenda.codigo_rfid,
          tipo_prenda: prenda.tipo_prenda,
          descripcion: prenda.descripcion,
          fecha_hora_lectura: lectura.fecha_hora_lectura,
        });
      }
    }

    res.json({
      resumen: {
        total_leidos_unicos: lecturasUnicas.length,
        validas: prendas_validas.length,
        no_registradas: codigos_no_registrados.length,
        otro_cliente: prendas_otro_cliente.length,
        inactivas: prendas_inactivas.length,
      },
      prendas_validas,
      codigos_no_registrados,
      prendas_otro_cliente,
      prendas_inactivas,
    });
  } catch (error) {
    res
      .status(500)
      .json({
        error: "Error al procesar el archivo de lecturas.",
        detalle: error.message,
      });
  }
});

router.post("/confirmar", async (req, res) => {
  try {
    const { id_cliente, etapa, observaciones, items } = req.body;

    if (!id_cliente || !etapa || !ETAPAS_VALIDAS.includes(etapa)) {
      return res
        .status(400)
        .json({ error: "Cliente y etapa válida son obligatorios." });
    }

    if (!Array.isArray(items) || items.length === 0) {
      return res
        .status(400)
        .json({
          error: "No hay prendas válidas para confirmar en la operación.",
        });
    }

    const cliente = await get("SELECT * FROM clientes WHERE id_cliente = ?", [
      id_cliente,
    ]);
    if (!cliente) {
      return res.status(404).json({ error: "Cliente no encontrado." });
    }

    const ahora = obtenerFechaHoraActual().completa;

    await run("BEGIN TRANSACTION");
    try {
      const opResult = await run(
        `INSERT INTO operaciones (id_cliente, etapa, fecha_hora, observaciones) VALUES (?, ?, ?, ?)`,
        [id_cliente, etapa, ahora, observaciones ? observaciones.trim() : null],
      );

      const id_operacion = opResult.lastID;
      const prendasInsertadas = new Set();

      for (const item of items) {
        if (!item.id_prenda || prendasInsertadas.has(item.id_prenda)) {
          continue;
        }

        const prendaValida = await get(
          "SELECT id_prenda, activa FROM prendas WHERE id_prenda = ? AND id_cliente = ?",
          [item.id_prenda, id_cliente],
        );

        if (!prendaValida) {
          throw new Error(
            `La prenda ID ${item.id_prenda} no pertenece al cliente seleccionado.`,
          );
        }

        if (Number(prendaValida.activa) !== 1) {
          throw new Error(
            `La prenda ID ${item.id_prenda} está desactivada y no puede incluirse en la operación.`,
          );
        }

        await run(
          `INSERT INTO movimientos (id_operacion, id_prenda, fecha_hora_lectura) VALUES (?, ?, ?)`,
          [id_operacion, item.id_prenda, item.fecha_hora_lectura || ahora],
        );

        prendasInsertadas.add(item.id_prenda);
      }

      if (prendasInsertadas.size === 0) {
        throw new Error("No se pudo registrar ningún movimiento válido.");
      }

      await run("COMMIT");

      const operacionCreada = await get(
        "SELECT * FROM operaciones WHERE id_operacion = ?",
        [id_operacion],
      );
      res.status(201).json({
        ...operacionCreada,
        total_prendas: prendasInsertadas.size,
      });
    } catch (txError) {
      await run("ROLLBACK");
      return res.status(400).json({ error: txError.message });
    }
  } catch (error) {
    res
      .status(500)
      .json({
        error: "Error al confirmar la operación.",
        detalle: error.message,
      });
  }
});

router.get("/:id_operacion/guia", async (req, res) => {
  try {
    const { id_operacion } = req.params;

    const operacion = await get(
      `SELECT 
         o.id_operacion,
         o.etapa,
         o.fecha_hora,
         o.observaciones,
         c.id_cliente,
         c.nombre_cliente,
         c.telefono,
         c.direccion
       FROM operaciones o
       INNER JOIN clientes c ON o.id_cliente = c.id_cliente
       WHERE o.id_operacion = ?`,
      [id_operacion],
    );

    if (!operacion) {
      return res
        .status(404)
        .json({ error: "Guía de operación no encontrada." });
    }

    const prendas = await all(
      `SELECT 
         p.id_prenda,
         p.codigo_rfid,
         p.tipo_prenda,
         p.descripcion,
         m.fecha_hora_lectura
       FROM movimientos m
       INNER JOIN prendas p ON m.id_prenda = p.id_prenda
       WHERE m.id_operacion = ?
       ORDER BY p.tipo_prenda ASC, p.codigo_rfid ASC`,
      [id_operacion],
    );

    res.json({
      numero_guia: `GUIA-${String(operacion.id_operacion).padStart(6, "0")}`,
      operacion,
      total_prendas: prendas.length,
      prendas,
    });
  } catch (error) {
    res
      .status(500)
      .json({
        error: "Error al obtener la guía de operación.",
        detalle: error.message,
      });
  }
});

module.exports = router;
