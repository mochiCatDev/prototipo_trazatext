const express = require("express");
const cors = require("cors");
const { initDatabase } = require("./db/database");

const clientesRoutes = require("./routes/clientes.routes");
const prendasRoutes = require("./routes/prendas.routes");
const operacionesRoutes = require("./routes/operaciones.routes");
const reportesRoutes = require("./routes/reportes.routes");

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

app.get("/api/health", (req, res) => {
  res.json({ estado: "ok", sistema: "TrazaTex API MVP" });
});

app.use("/api/clientes", clientesRoutes);
app.use("/api/prendas", prendasRoutes);
app.use("/api/operaciones", operacionesRoutes);
app.use("/api/reportes", reportesRoutes);

app.use((err, req, res, next) => {
  if (err && err.code === "LIMIT_FILE_SIZE") {
    return res
      .status(400)
      .json({ error: "El archivo excede el tamaño máximo permitido (5 MB)." });
  }
  res
    .status(500)
    .json({ error: "Error interno del servidor.", detalle: err?.message });
});

initDatabase()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Servidor TrazaTex corriendo en http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error("No se pudo inicializar la base de datos:", err);
    process.exit(1);
  });
