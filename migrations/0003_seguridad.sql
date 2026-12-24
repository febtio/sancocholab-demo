-- Límites de uso (intentos de entrada, formularios, asistente) y autorización de datos personales
CREATE TABLE IF NOT EXISTS limites (
  clave TEXT PRIMARY KEY,           -- huella (SHA-256) de acción + IP o cuenta; nunca se guarda la IP
  n INTEGER NOT NULL DEFAULT 0,
  vence INTEGER NOT NULL            -- milisegundos
);
CREATE INDEX IF NOT EXISTS idx_limites_vence ON limites(vence);
ALTER TABLE mensajes ADD COLUMN autorizo_en TEXT; -- cuándo aceptó el tratamiento de sus datos
