const express = require("express");
const router = express.Router();
const { all, get, run } = require("../db/database");

router.delete("/historial/:id_movimiento", async (req, res) => {
  try {
    const { id_movimiento } = req.params;
    const mov = await get(
      "SELECT id_movimiento, id_operacion FROM movimientos WHERE id_movimiento = ?",
      [id_movimiento],
    );
    if (!mov) {
      return res.status(404).json({ error: "Movimiento no encontrado." });
    }

    await run("BEGIN TRANSACTION");
    try {
      await run("DELETE FROM movimientos WHERE id_movimiento = ?", [id_movimiento]);
      // Limpia operación vacía para no dejar registros huérfanos.
      await run(
        `DELETE FROM operaciones
         WHERE id_operacion = ?
           AND NOT EXISTS (SELECT 1 FROM movimientos m WHERE m.id_operacion = operaciones.id_operacion)`,
        [mov.id_operacion],
      );
      await run("COMMIT");
    } catch (txErr) {
      await run("ROLLBACK");
      throw txErr;
    }

    res.json({ mensaje: "Movimiento eliminado correctamente." });
  } catch (error) {
    res.status(500).json({
      error: "Error al eliminar el movimiento.",
      detalle: error.message,
    });
  }
});

router.delete("/historial", async (req, res) => {
  try {
    await run("BEGIN TRANSACTION");
    try {
      await run("DELETE FROM movimientos");
      await run("DELETE FROM operaciones");
      await run("COMMIT");
    } catch (txErr) {
      await run("ROLLBACK");
      throw txErr;
    }
    res.json({ mensaje: "Historial limpiado correctamente." });
  } catch (error) {
    res.status(500).json({
      error: "Error al limpiar el historial.",
      detalle: error.message,
    });
  }
});

router.get("/historial", async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limitRaw = parseInt(req.query.limit, 10) || 10;
    const limit = Math.min(50, Math.max(1, limitRaw));
    const offset = (page - 1) * limit;

    const totalRow = await get("SELECT COUNT(*) AS total FROM movimientos");
    const total = totalRow?.total || 0;
    const totalPages = Math.max(1, Math.ceil(total / limit));

    const movimientos = await all(
      `SELECT 
         m.id_movimiento,
         m.fecha_hora_lectura,
         o.id_operacion,
         o.etapa,
         o.fecha_hora AS fecha_operacion,
         o.observaciones,
         p.id_prenda,
         p.codigo_rfid,
         p.tipo_prenda,
         c.id_cliente,
         c.nombre_cliente
       FROM movimientos m
       INNER JOIN operaciones o ON m.id_operacion = o.id_operacion
       INNER JOIN prendas p ON m.id_prenda = p.id_prenda
       INNER JOIN clientes c ON p.id_cliente = c.id_cliente
       ORDER BY m.fecha_hora_lectura DESC, m.id_movimiento DESC
       LIMIT ? OFFSET ?`,
      [limit, offset],
    );

    res.json({
      movimientos,
      paginacion: {
        page,
        limit,
        total,
        total_pages: totalPages,
        has_prev: page > 1,
        has_next: page < totalPages,
      },
    });
  } catch (error) {
    res.status(500).json({
      error: "Error al listar el historial.",
      detalle: error.message,
    });
  }
});

router.get("/", async (req, res) => {
  try {
    const { id_cliente } = req.query;
    if (id_cliente) {
      const prendas = await all(
        `SELECT p.*, c.nombre_cliente 
         FROM prendas p
         INNER JOIN clientes c ON p.id_cliente = c.id_cliente
         WHERE p.id_cliente = ?
         ORDER BY p.creado_en DESC`,
        [id_cliente],
      );
      return res.json(prendas);
    }

    const prendas = await all(
      `SELECT p.*, c.nombre_cliente 
       FROM prendas p
       INNER JOIN clientes c ON p.id_cliente = c.id_cliente
       ORDER BY p.creado_en DESC`,
    );
    res.json(prendas);
  } catch (error) {
    res
      .status(500)
      .json({ error: "Error al listar prendas.", detalle: error.message });
  }
});

router.post("/", async (req, res) => {
  try {
    const { codigo_rfid, tipo_prenda, descripcion, id_cliente } = req.body;

    if (!codigo_rfid || !codigo_rfid.trim()) {
      return res.status(400).json({ error: "El código RFID es obligatorio." });
    }
    if (!tipo_prenda || !tipo_prenda.trim()) {
      return res
        .status(400)
        .json({ error: "El tipo de prenda es obligatorio." });
    }
    if (!id_cliente) {
      return res
        .status(400)
        .json({ error: "Debe asociar la prenda a un cliente." });
    }

    const cliente = await get(
      "SELECT id_cliente FROM clientes WHERE id_cliente = ?",
      [id_cliente],
    );
    if (!cliente) {
      return res
        .status(404)
        .json({ error: "El cliente seleccionado no existe." });
    }

    const codigoNormalizado = codigo_rfid.trim().toUpperCase();

    const duplicada = await get(
      `SELECT p.codigo_rfid, c.nombre_cliente 
       FROM prendas p 
       INNER JOIN clientes c ON p.id_cliente = c.id_cliente 
       WHERE p.codigo_rfid = ?`,
      [codigoNormalizado],
    );

    if (duplicada) {
      return res.status(409).json({
        error: `El código RFID "${codigoNormalizado}" ya está registrado a nombre de ${duplicada.nombre_cliente}.`,
      });
    }

    const resultado = await run(
      `INSERT INTO prendas (codigo_rfid, tipo_prenda, descripcion, id_cliente) VALUES (?, ?, ?, ?)`,
      [
        codigoNormalizado,
        tipo_prenda.trim(),
        descripcion ? descripcion.trim() : null,
        id_cliente,
      ],
    );

    const nuevaPrenda = await get(
      `SELECT p.*, c.nombre_cliente 
       FROM prendas p 
       INNER JOIN clientes c ON p.id_cliente = c.id_cliente 
       WHERE p.id_prenda = ?`,
      [resultado.lastID],
    );

    res.status(201).json(nuevaPrenda);
  } catch (error) {
    if (error.message && error.message.includes("UNIQUE constraint failed")) {
      return res
        .status(409)
        .json({ error: "El código RFID ya existe en el sistema." });
    }
    res
      .status(500)
      .json({ error: "Error al registrar la prenda.", detalle: error.message });
  }
});

router.get("/:codigo_rfid/historial", async (req, res) => {
  try {
    const entrada = req.params.codigo_rfid.trim();
    const codigo = entrada.toUpperCase();
    const soloDigitos = entrada.replace(/\D/g, "");
    const esNumerico = /^\d+$/.test(entrada);

    let prenda = await get(
      `SELECT p.*, c.nombre_cliente, c.telefono AS telefono_cliente 
       FROM prendas p
       INNER JOIN clientes c ON p.id_cliente = c.id_cliente
       WHERE UPPER(p.codigo_rfid) = ?`,
      [codigo],
    );

    // Permitir búsqueda solo por número (ej: "00102" o "102") sin prefijo RFID.
    if (!prenda && soloDigitos) {
      const numero = parseInt(soloDigitos, 10);
      const candidatos = await all(
        `SELECT p.*, c.nombre_cliente, c.telefono AS telefono_cliente 
         FROM prendas p
         INNER JOIN clientes c ON p.id_cliente = c.id_cliente
         WHERE CAST(REPLACE(REPLACE(UPPER(p.codigo_rfid), 'RFID-', ''), 'RFID', '') AS INTEGER) = ?
         ORDER BY p.id_prenda DESC`,
        [numero],
      );

      if (candidatos.length === 1) {
        prenda = candidatos[0];
      } else if (candidatos.length > 1) {
        // Si hay más de una coincidencia numérica, preferir coincidencia exacta de sufijo.
        prenda =
          candidatos.find((p) => String(p.codigo_rfid).toUpperCase().endsWith(soloDigitos)) ||
          candidatos.find((p) => String(p.codigo_rfid).toUpperCase().endsWith(String(numero))) ||
          candidatos[0];
      } else if (candidatos.length === 0 && !esNumerico) {
        // Fallback para entradas mixtas: buscar por coincidencia parcial del texto ingresado.
        prenda = await get(
          `SELECT p.*, c.nombre_cliente, c.telefono AS telefono_cliente 
           FROM prendas p
           INNER JOIN clientes c ON p.id_cliente = c.id_cliente
           WHERE UPPER(p.codigo_rfid) LIKE ?
           ORDER BY p.id_prenda DESC
           LIMIT 1`,
          [`%${codigo}%`],
        );
      }
    } else if (!prenda) {
      // Sin dígitos: intentar coincidencia parcial por texto.
      prenda = await get(
        `SELECT p.*, c.nombre_cliente, c.telefono AS telefono_cliente 
         FROM prendas p
         INNER JOIN clientes c ON p.id_cliente = c.id_cliente
         WHERE UPPER(p.codigo_rfid) LIKE ?
         ORDER BY p.id_prenda DESC
         LIMIT 1`,
        [`%${codigo}%`],
      );
    }

    if (!prenda) {
      return res.status(404).json({
        error: `No se encontró ninguna prenda con el código "${entrada}". Puedes buscar por el código completo (ej. RFID-00102) o solo por el número (ej. 00102 o 102).`,
      });
    }

    const movimientos = await all(
      `SELECT 
         m.id_movimiento,
         m.fecha_hora_lectura,
         o.id_operacion,
         o.etapa,
         o.fecha_hora AS fecha_operacion,
         o.observaciones
       FROM movimientos m
       INNER JOIN operaciones o ON m.id_operacion = o.id_operacion
       WHERE m.id_prenda = ?
       ORDER BY m.fecha_hora_lectura ASC, m.id_movimiento ASC`,
      [prenda.id_prenda],
    );

    res.json({
      prenda,
      movimientos,
    });
  } catch (error) {
    res.status(500).json({
      error: "Error al consultar el historial de la prenda.",
      detalle: error.message,
    });
  }
});

router.patch("/:id/estado", async (req, res) => {
  try {
    const { id } = req.params;
    const { activa } = req.body;

    const prenda = await get("SELECT * FROM prendas WHERE id_prenda = ?", [id]);
    if (!prenda) {
      return res.status(404).json({ error: "Prenda no encontrada." });
    }

    const nuevoEstado =
      activa !== undefined ? (activa ? 1 : 0) : prenda.activa === 1 ? 0 : 1;

    await run("UPDATE prendas SET activa = ? WHERE id_prenda = ?", [
      nuevoEstado,
      id,
    ]);
    const actualizada = await get(
      `SELECT p.*, c.nombre_cliente
       FROM prendas p
       INNER JOIN clientes c ON p.id_cliente = c.id_cliente
       WHERE p.id_prenda = ?`,
      [id],
    );

    res.json(actualizada);
  } catch (error) {
    res
      .status(500)
      .json({
        error: "Error al actualizar el estado de la prenda.",
        detalle: error.message,
      });
  }
});

router.delete("/cliente/:id_cliente", async (req, res) => {
  try {
    const { id_cliente } = req.params;
    const cliente = await get("SELECT id_cliente FROM clientes WHERE id_cliente = ?", [id_cliente]);
    if (!cliente) {
      return res.status(404).json({ error: "Cliente no encontrado." });
    }

    const contar = await get("SELECT COUNT(*) AS total FROM prendas WHERE id_cliente = ?", [id_cliente]);
    const total = contar?.total || 0;
    if (total === 0) {
      return res.json({ mensaje: "El cliente no tiene prendas para eliminar.", eliminadas: 0 });
    }

    // Solo elimina prendas sin movimientos (las que tienen historial se conservan).
    const conMovs = await get(
      `SELECT COUNT(*) AS total
       FROM prendas p
       WHERE p.id_cliente = ?
         AND EXISTS (SELECT 1 FROM movimientos m WHERE m.id_prenda = p.id_prenda)`,
      [id_cliente],
    );

    const resultado = await run(
      `DELETE FROM prendas
       WHERE id_cliente = ?
         AND NOT EXISTS (SELECT 1 FROM movimientos m WHERE m.id_prenda = prendas.id_prenda)`,
      [id_cliente],
    );

    const eliminadas = resultado?.changes ?? 0;
    const bloqueadas = conMovs?.total || 0;

    if (eliminadas === 0 && bloqueadas > 0) {
      return res.status(409).json({
        error: "No se pudieron eliminar prendas porque tienen historial. Puedes desactivarlas o limpiar el historial primero.",
        bloqueadas,
      });
    }

    res.json({
      mensaje: bloqueadas > 0
        ? `Se eliminaron ${eliminadas} prenda(s). ${bloqueadas} no se eliminaron porque tienen historial.`
        : `Se eliminaron ${eliminadas} prenda(s) del cliente.`,
      eliminadas,
      bloqueadas,
    });
  } catch (error) {
    res.status(500).json({ error: "Error al eliminar prendas del cliente.", detalle: error.message });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const { id } = req.params;

    const prenda = await get("SELECT * FROM prendas WHERE id_prenda = ?", [id]);
    if (!prenda) {
      return res.status(404).json({ error: "Prenda no encontrada." });
    }

    const tieneMovimientos = await get(
      "SELECT COUNT(*) AS total FROM movimientos WHERE id_prenda = ?",
      [id],
    );

    if (tieneMovimientos && tieneMovimientos.total > 0) {
      return res.status(409).json({
        error:
          "La prenda ya tiene movimientos en el historial. Desactívala en lugar de eliminarla.",
      });
    }

    await run("DELETE FROM prendas WHERE id_prenda = ?", [id]);
    res.json({ mensaje: "Prenda eliminada correctamente." });
  } catch (error) {
    res
      .status(500)
      .json({ error: "Error al eliminar la prenda.", detalle: error.message });
  }
});

module.exports = router;
