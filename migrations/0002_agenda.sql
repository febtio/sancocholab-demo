-- Agenda: eventos (lo que viene / lo que pasó) y noticias de la fundación
CREATE TABLE IF NOT EXISTS publicaciones (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tipo TEXT NOT NULL CHECK (tipo IN ('evento','noticia')),
  titulo TEXT NOT NULL,
  titulo_en TEXT,
  resumen TEXT,
  resumen_en TEXT,
  fecha_inicio TEXT NOT NULL,          -- 'AAAA-MM-DDTHH:MM' hora de Colombia (noticias: fecha de publicación)
  fecha_fin TEXT,
  lugar TEXT,
  foto_archivo_id INTEGER REFERENCES archivos(id),
  publicado INTEGER NOT NULL DEFAULT 1,
  creado_por INTEGER REFERENCES usuarios(id),
  creado_en TEXT NOT NULL DEFAULT (datetime('now')),
  actualizado_en TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_publicaciones_fecha ON publicaciones(publicado, fecha_inicio);
