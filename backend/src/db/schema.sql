PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS clientes
    (
        id_cliente     INTEGER PRIMARY KEY AUTOINCREMENT,
        nombre_cliente TEXT NOT NULL                    ,
        telefono       TEXT NOT NULL                    ,
        direccion      TEXT                             ,
        activo         INTEGER NOT NULL DEFAULT 1       ,
        creado_en      DATETIME NOT NULL DEFAULT (datetime('now', 'localtime'))
    )
;
CREATE TABLE IF NOT EXISTS prendas
    (
        id_prenda   INTEGER PRIMARY KEY AUTOINCREMENT                       ,
        codigo_rfid TEXT NOT NULL UNIQUE                                    ,
        tipo_prenda TEXT NOT NULL                                           ,
        descripcion TEXT                                                    ,
        id_cliente  INTEGER NOT NULL                                        ,
        creado_en   DATETIME NOT NULL DEFAULT (datetime('now', 'localtime')),
        FOREIGN KEY (id_cliente) REFERENCES clientes (id_cliente) ON
        DELETE
            RESTRICT );
CREATE TABLE IF NOT EXISTS operaciones
    (
        id_operacion  INTEGER PRIMARY KEY AUTOINCREMENT                                            ,
        id_cliente    INTEGER NOT NULL                                                             ,
        etapa         TEXT NOT NULL CHECK (etapa IN ('retiro', 'recepcion', 'despacho', 'entrega')),
        fecha_hora    DATETIME NOT NULL DEFAULT (datetime('now', 'localtime'))                     ,
        observaciones TEXT                                                                         ,
        FOREIGN KEY (id_cliente) REFERENCES clientes (id_cliente) ON
        DELETE
            RESTRICT );
CREATE TABLE IF NOT EXISTS movimientos
    (
        id_movimiento      INTEGER PRIMARY KEY AUTOINCREMENT,
        id_operacion       INTEGER NOT NULL                 ,
        id_prenda          INTEGER NOT NULL                 ,
        fecha_hora_lectura DATETIME NOT NULL                ,
        FOREIGN KEY (id_operacion) REFERENCES operaciones (id_operacion) ON
        DELETE
            RESTRICT
            ,
            FOREIGN KEY (id_prenda) REFERENCES prendas (id_prenda) ON
        DELETE
            RESTRICT
            ,
            UNIQUE (id_operacion, id_prenda) );
CREATE INDEX IF
NOT EXISTS idx_prendas_rfid ON prendas
    (
        codigo_rfid
    )
;
CREATE INDEX IF
NOT EXISTS idx_prendas_cliente ON prendas
    (
        id_cliente
    )
;
CREATE INDEX IF
NOT EXISTS idx_movimientos_prenda ON movimientos
    (
        id_prenda
    )
;
CREATE INDEX IF
NOT EXISTS idx_operaciones_cliente_fecha ON operaciones
    (
        id_cliente,
        fecha_hora
    )
;
CREATE TABLE IF NOT EXISTS prendas
    (
        id_prenda   INTEGER PRIMARY KEY AUTOINCREMENT                       ,
        codigo_rfid TEXT NOT NULL UNIQUE                                    ,
        tipo_prenda TEXT NOT NULL                                           ,
        descripcion TEXT                                                    ,
        id_cliente  INTEGER NOT NULL                                        ,
        activa      INTEGER NOT NULL DEFAULT 1                              ,
        creado_en   DATETIME NOT NULL DEFAULT (datetime('now', 'localtime')),
        FOREIGN KEY (id_cliente) REFERENCES clientes (id_cliente) ON
        DELETE
            RESTRICT );