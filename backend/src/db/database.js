const { DatabaseSync } = require("node:sqlite");
const fs = require("fs");
const path = require("path");

const dbPath = path.join(__dirname, "..", "..", "trazatex.sqlite");
const schemaPath = path.join(__dirname, "schema.sql");

const db = new DatabaseSync(dbPath);

function run(sql, params = []) {
  const stmt = db.prepare(sql);
  const info = stmt.run(...params);
  return {
    lastID: Number(info.lastInsertRowid),
    changes: Number(info.changes),
  };
}

function get(sql, params = []) {
  const stmt = db.prepare(sql);
  return stmt.get(...params);
}

function all(sql, params = []) {
  const stmt = db.prepare(sql);
  return stmt.all(...params);
}

function exec(sql) {
  db.exec(sql);
}

async function initDatabase() {
  const schema = fs.readFileSync(schemaPath, "utf-8");
  exec(schema);
}

module.exports = {
  db,
  run,
  get,
  all,
  exec,
  initDatabase,
};
