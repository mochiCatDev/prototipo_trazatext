const express = require("express");
const router = express.Router();
const { all, get, run } = require("../db/database");

router.get("/", async (req, res) => {
  try {
    const q = (req.query.q || "").trim();
    if (q) {
      const filtro = `%${q}%`;
      const clientes = await all(
        `SELECT * FROM clientes 
         WHERE nombre_cliente LIKE ? OR telefono LIKE ? 
         ORDER BY nombre_cliente ASC`,
        [filtro, filtro],
      );
      return res.json(clientes);
    }

    const clientes = await all(
      "SELECT * FROM clientes ORDER BY nombre_cliente ASC",
    );
    res.json(clientes);
  } catch (error) {
    res
      .status(500)
      .json({ error: "Error al consultar clientes.", detalle: error.message });
  }
});

router.post("/", async (req, res) => {
  try {
    const { nombre_cliente, telefono, direccion } = req.body;

    if (!nombre_cliente || !nombre_cliente.trim()) {
      return res
        .status(400)
        .json({ error: "El nombre del cliente es obligatorio." });
    }
    if (!telefono || !telefono.trim()) {
      return res
        .status(400)
        .json({ error: "El teléfono del cliente es obligatorio." });
    }

    const resultado = await run(
      `INSERT INTO clientes (nombre_cliente, telefono, direccion) VALUES (?, ?, ?)`,
      [
        nombre_cliente.trim(),
        telefono.trim(),
        direccion ? direccion.trim() : null,
      ],
    );

    const nuevoCliente = await get(
      "SELECT * FROM clientes WHERE id_cliente = ?",
      [resultado.lastID],
    );
    res.status(201).json(nuevoCliente);
  } catch (error) {
    res
      .status(500)
      .json({
        error: "Error al registrar el cliente.",
        detalle: error.message,
      });
  }
});

router.put("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { nombre_cliente, telefono, direccion, activo } = req.body;

    const existente = await get("SELECT * FROM clientes WHERE id_cliente = ?", [
      id,
    ]);
    if (!existente) {
      return res.status(404).json({ error: "Cliente no encontrado." });
    }

    if (
      !nombre_cliente ||
      !nombre_cliente.trim() ||
      !telefono ||
      !telefono.trim()
    ) {
      return res
        .status(400)
        .json({ error: "Nombre y teléfono son obligatorios." });
    }

    const estadoActivo =
      activo !== undefined ? (activo ? 1 : 0) : existente.activo;

    await run(
      `UPDATE clientes 
       SET nombre_cliente = ?, telefono = ?, direccion = ?, activo = ? 
       WHERE id_cliente = ?`,
      [
        nombre_cliente.trim(),
        telefono.trim(),
        direccion !== undefined
          ? direccion
            ? direccion.trim()
            : null
          : existente.direccion,
        estadoActivo,
        id,
      ],
    );

    const actualizado = await get(
      "SELECT * FROM clientes WHERE id_cliente = ?",
      [id],
    );
    res.json(actualizado);
  } catch (error) {
    res
      .status(500)
      .json({
        error: "Error al actualizar el cliente.",
        detalle: error.message,
      });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const cliente = await get("SELECT * FROM clientes WHERE id_cliente = ?", [id]);
    if (!cliente) {
      return res.status(404).json({ error: "Cliente no encontrado." });
    }

    const prendas = await get("SELECT COUNT(*) AS total FROM prendas WHERE id_cliente = ?", [id]);
    if ((prendas?.total || 0) > 0) {
      return res.status(409).json({
        error: "No se puede eliminar el cliente porque tiene prendas registradas. Elimina o reasigna sus prendas primero.",
      });
    }

    const ops = await get("SELECT COUNT(*) AS total FROM operaciones WHERE id_cliente = ?", [id]);
    if ((ops?.total || 0) > 0) {
      return res.status(409).json({
        error: "No se puede eliminar el cliente porque tiene operaciones registradas.",
      });
    }

    await run("DELETE FROM clientes WHERE id_cliente = ?", [id]);
    res.json({ mensaje: "Cliente eliminado correctamente." });
  } catch (error) {
    res.status(500).json({ error: "Error al eliminar el cliente.", detalle: error.message });
  }
});

module.exports = router;
