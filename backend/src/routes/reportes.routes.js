const express = require("express");
const router = express.Router();
const { all, get } = require("../db/database");

router.get("/cliente", async (req, res) => {
  try {
    const { id_cliente, desde, hasta } = req.query;

    if (!id_cliente) {
      return res.status(400).json({ error: "Debe seleccionar un cliente." });
    }

    const cliente = await get("SELECT * FROM clientes WHERE id_cliente = ?", [
      id_cliente,
    ]);
    if (!cliente) {
      return res.status(404).json({ error: "Cliente no encontrado." });
    }

    const params = [id_cliente];
    let filtroFecha = "";

    if (desde) {
      filtroFecha += " AND date(o.fecha_hora) >= date(?)";
      params.push(desde);
    }
    if (hasta) {
      filtroFecha += " AND date(o.fecha_hora) <= date(?)";
      params.push(hasta);
    }

    const operaciones = await all(
      `SELECT 
         o.id_operacion,
         o.etapa,
         o.fecha_hora,
         o.observaciones,
         COUNT(m.id_movimiento) AS total_prendas
       FROM operaciones o
       LEFT JOIN movimientos m ON o.id_operacion = m.id_operacion
       WHERE o.id_cliente = ? ${filtroFecha}
       GROUP BY o.id_operacion
       ORDER BY o.fecha_hora DESC`,
      params,
    );

    const prendasCliente = await all(
      `SELECT id_prenda, codigo_rfid, tipo_prenda, descripcion, creado_en
       FROM prendas
       WHERE id_cliente = ?
       ORDER BY codigo_rfid ASC`,
      [id_cliente],
    );

    res.json({
      cliente,
      periodo: { desde: desde || null, hasta: hasta || null },
      total_operaciones: operaciones.length,
      operaciones,
      prendas_registradas: prendasCliente,
    });
  } catch (error) {
    res
      .status(500)
      .json({
        error: "Error al generar la consulta por cliente.",
        detalle: error.message,
      });
  }
});

router.get("/mensual", async (req, res) => {
  try {
    const { id_cliente, mes } = req.query;

    if (!id_cliente) {
      return res.status(400).json({ error: "Debe seleccionar un cliente." });
    }
    if (!mes || !/^\d{4}-\d{2}$/.test(mes)) {
      return res
        .status(400)
        .json({
          error: "Debe indicar el mes en formato YYYY-MM (ej. 2026-12).",
        });
    }

    const cliente = await get("SELECT * FROM clientes WHERE id_cliente = ?", [
      id_cliente,
    ]);
    if (!cliente) {
      return res.status(404).json({ error: "Cliente no encontrado." });
    }

    const desglosePorTipo = await all(
      `SELECT 
         p.tipo_prenda,
         COUNT(m.id_movimiento) AS cantidad
       FROM movimientos m
       INNER JOIN operaciones o ON m.id_operacion = o.id_operacion
       INNER JOIN prendas p ON m.id_prenda = p.id_prenda
       WHERE o.id_cliente = ?
         AND o.etapa = 'recepcion'
         AND strftime('%Y-%m', o.fecha_hora) = ?
       GROUP BY p.tipo_prenda
       ORDER BY cantidad DESC, p.tipo_prenda ASC`,
      [id_cliente, mes],
    );

    const totalGeneral = desglosePorTipo.reduce(
      (acc, fila) => acc + fila.cantidad,
      0,
    );

    const operacionesRecepcion = await all(
      `SELECT 
         o.id_operacion,
         o.fecha_hora,
         o.observaciones,
         COUNT(m.id_movimiento) AS cantidad_prendas
       FROM operaciones o
       INNER JOIN movimientos m ON o.id_operacion = m.id_operacion
       WHERE o.id_cliente = ?
         AND o.etapa = 'recepcion'
         AND strftime('%Y-%m', o.fecha_hora) = ?
       GROUP BY o.id_operacion
       ORDER BY o.fecha_hora ASC`,
      [id_cliente, mes],
    );

    res.json({
      cliente,
      mes,
      criterio_conteo: "Recepción en lavandería (recepcion)",
      total_prendas_procesadas: totalGeneral,
      desglose_por_tipo: desglosePorTipo,
      operaciones_recepcion: operacionesRecepcion,
    });
  } catch (error) {
    res
      .status(500)
      .json({
        error: "Error al generar el reporte mensual.",
        detalle: error.message,
      });
  }
});

module.exports = router;
