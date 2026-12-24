export class ErrorApi extends Error {
  constructor(estado, mensaje) {
    super(mensaje);
    this.estado = estado;
  }
}

export const noAutorizado = () => new ErrorApi(401, 'Debes iniciar sesión.');
export const prohibido = () => new ErrorApi(403, 'Tu rol no tiene permiso para esta acción.');
export const noEncontrado = (que = 'Recurso') => new ErrorApi(404, `${que} no encontrado.`);
export const invalido = (m) => new ErrorApi(400, m);

export function json(datos, estado = 200, extra = {}) {
  return new Response(JSON.stringify(datos), {
    status: estado,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...extra },
  });
}

export async function leerJson(request) {
  let d;
  try {
    d = await request.json();
  } catch {
    throw invalido('El cuerpo de la solicitud no es JSON válido.');
  }
  if (!d || typeof d !== 'object' || Array.isArray(d)) throw invalido('El cuerpo de la solicitud no es válido.');
  return d;
}

// Contraseñas: mínimo 10 caracteres y nada demasiado obvio
const OBVIAS = /^(.)\1+$|contrase|password|qwerty|12345|sancocho|abcdef/i;
export function claveSegura(v, campo = 'contraseña') {
  const c = String(v ?? '');
  if (c.length < 10) throw invalido(`La ${campo} debe tener al menos 10 caracteres.`);
  if (c.length > 200) throw invalido(`La ${campo} es demasiado larga.`);
  if (OBVIAS.test(c)) throw invalido(`Esa ${campo} es fácil de adivinar. Usa una frase o una mezcla de palabras y números.`);
  return c;
}

export const hoyBogota = () => new Date(Date.now() - 5 * 36e5).toISOString().slice(0, 10);

export function texto(v, max = 2000) {
  if (v === undefined || v === null) return null;
  const s = String(v).trim();
  return s ? s.slice(0, max) : null;
}

export function requerido(v, campo, max = 500) {
  const s = texto(v, max);
  if (!s) throw invalido(`Falta el campo: ${campo}.`);
  return s;
}

export function entero(v, campo, { min = 0, requerido: req = false } = {}) {
  if (v === undefined || v === null || v === '') {
    if (req) throw invalido(`Falta el campo: ${campo}.`);
    return null;
  }
  const n = Math.round(Number(v));
  if (!Number.isFinite(n) || n < min) throw invalido(`El campo ${campo} debe ser un número válido.`);
  return n;
}

export function correoValido(c) {
  return typeof c === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.trim());
}

export async function registrar(db, entidad, entidadId, accion, usuarioId, comentario = null) {
  await db
    .prepare('INSERT INTO historial (entidad, entidad_id, accion, comentario, usuario_id) VALUES (?, ?, ?, ?, ?)')
    .bind(entidad, entidadId, accion, comentario, usuarioId ?? null)
    .run();
}
