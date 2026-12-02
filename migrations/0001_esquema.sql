-- SancochoLab — esquema de la base de datos (Cloudflare D1 / SQLite)
-- Roles: admin, coordinacion, tesoreria, responsable, miembro

CREATE TABLE IF NOT EXISTS usuarios (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nombre TEXT NOT NULL,
  correo TEXT NOT NULL UNIQUE,
  rol TEXT NOT NULL CHECK (rol IN ('admin','coordinacion','tesoreria','responsable','miembro')),
  clave_hash TEXT NOT NULL,
  clave_sal TEXT NOT NULL,
  activo INTEGER NOT NULL DEFAULT 1,
  telefono TEXT,
  creado_en TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS sesiones (
  token TEXT PRIMARY KEY,
  usuario_id INTEGER NOT NULL REFERENCES usuarios(id),
  expira_en TEXT NOT NULL,
  creado_en TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_sesiones_usuario ON sesiones(usuario_id);

-- Archivos: fotos, facturas (imagen/PDF/XML). Se guardan en R2 si está activo; si no, en esta tabla (máx. ~1,8 MB).
CREATE TABLE IF NOT EXISTS archivos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nombre TEXT NOT NULL,
  mime TEXT NOT NULL,
  tamano INTEGER NOT NULL,
  almacen TEXT NOT NULL CHECK (almacen IN ('r2','d1','estatico')), -- 'estatico': archivos de ejemplo servidos desde /public/demo
  clave_r2 TEXT,
  datos BLOB,
  privado INTEGER NOT NULL DEFAULT 1,
  subido_por INTEGER REFERENCES usuarios(id),
  creado_en TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS programas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  orden INTEGER NOT NULL DEFAULT 0,
  nombre TEXT NOT NULL,
  descripcion TEXT NOT NULL,
  meta TEXT,
  costo TEXT,
  duracion TEXT,
  activo INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS proyectos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  titulo TEXT NOT NULL,
  resumen TEXT,
  descripcion TEXT,
  territorio TEXT,
  beneficiarios TEXT,
  tema TEXT NOT NULL DEFAULT 'Juventudes',
  anio TEXT,
  enlace_externo TEXT,
  estado TEXT NOT NULL DEFAULT 'borrador' CHECK (estado IN ('borrador','en_revision','publicado','devuelto','archivado')),
  comentario_revision TEXT,
  autor_id INTEGER REFERENCES usuarios(id),
  portada_archivo_id INTEGER REFERENCES archivos(id),
  creado_en TEXT NOT NULL DEFAULT (datetime('now')),
  actualizado_en TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Ollas comunitarias: flujo
-- borrador -> presupuesto_enviado -> presupuesto_aprobado -> realizada -> en_revision -> cerrada
--             (devuelta vuelve a borrador con comentario)                    (cancelada en cualquier punto antes de cerrar)
CREATE TABLE IF NOT EXISTS ollas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nombre TEXT NOT NULL,
  fecha TEXT NOT NULL,
  lugar TEXT NOT NULL,
  territorio TEXT,
  descripcion TEXT,
  platos_estimados INTEGER,
  platos_servidos INTEGER,
  voluntarios INTEGER,
  estado TEXT NOT NULL DEFAULT 'borrador' CHECK (estado IN ('borrador','presupuesto_enviado','presupuesto_aprobado','realizada','en_revision','cerrada','cancelada')),
  comentario_revision TEXT,
  responsable_id INTEGER NOT NULL REFERENCES usuarios(id),
  aprobado_por INTEGER REFERENCES usuarios(id),
  cerrado_por INTEGER REFERENCES usuarios(id),
  creado_en TEXT NOT NULL DEFAULT (datetime('now')),
  actualizado_en TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_ollas_estado ON ollas(estado);

CREATE TABLE IF NOT EXISTS presupuesto_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  olla_id INTEGER NOT NULL REFERENCES ollas(id) ON DELETE CASCADE,
  concepto TEXT NOT NULL,
  categoria TEXT NOT NULL DEFAULT 'Alimentos',
  cantidad REAL NOT NULL DEFAULT 1,
  valor_unitario INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS facturas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  olla_id INTEGER NOT NULL REFERENCES ollas(id) ON DELETE CASCADE,
  tipo TEXT NOT NULL DEFAULT 'factura_electronica' CHECK (tipo IN ('factura_electronica','factura_papel','recibo','cuenta_cobro','otro')),
  proveedor TEXT NOT NULL,
  nit TEXT,
  numero TEXT,
  fecha TEXT,
  concepto TEXT,
  categoria TEXT NOT NULL DEFAULT 'Alimentos',
  valor INTEGER NOT NULL,
  archivo_id INTEGER REFERENCES archivos(id),
  xml_archivo_id INTEGER REFERENCES archivos(id),
  estado TEXT NOT NULL DEFAULT 'pendiente' CHECK (estado IN ('pendiente','aprobada','rechazada')),
  comentario_revision TEXT,
  revisado_por INTEGER REFERENCES usuarios(id),
  revisado_en TEXT,
  subido_por INTEGER REFERENCES usuarios(id),
  creado_en TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_facturas_olla ON facturas(olla_id);
CREATE INDEX IF NOT EXISTS idx_facturas_estado ON facturas(estado);

-- Fotos y videos (YouTube) de ollas y proyectos. Se publican solo tras aprobación y con autorización de imagen.
CREATE TABLE IF NOT EXISTS medios (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  entidad TEXT NOT NULL CHECK (entidad IN ('olla','proyecto')),
  entidad_id INTEGER NOT NULL,
  tipo TEXT NOT NULL CHECK (tipo IN ('foto','video')),
  archivo_id INTEGER REFERENCES archivos(id),
  url_video TEXT,
  descripcion TEXT,
  autorizacion_imagen INTEGER NOT NULL DEFAULT 0,
  estado TEXT NOT NULL DEFAULT 'pendiente' CHECK (estado IN ('pendiente','aprobado','rechazado')),
  subido_por INTEGER REFERENCES usuarios(id),
  creado_en TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_medios_entidad ON medios(entidad, entidad_id);

CREATE TABLE IF NOT EXISTS mensajes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nombre TEXT NOT NULL,
  correo TEXT NOT NULL,
  telefono TEXT,
  tipo TEXT NOT NULL DEFAULT 'otro' CHECK (tipo IN ('voluntariado','donacion','alianza','inscripcion','otro')),
  mensaje TEXT NOT NULL,
  atendido INTEGER NOT NULL DEFAULT 0,
  creado_en TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Trazabilidad: quién aprobó, devolvió o cambió qué y cuándo
CREATE TABLE IF NOT EXISTS historial (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  entidad TEXT NOT NULL,
  entidad_id INTEGER NOT NULL,
  accion TEXT NOT NULL,
  comentario TEXT,
  usuario_id INTEGER REFERENCES usuarios(id),
  creado_en TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_historial_entidad ON historial(entidad, entidad_id);
