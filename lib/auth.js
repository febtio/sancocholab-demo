// Contraseñas con PBKDF2-SHA256 (WebCrypto) y sesiones guardadas en D1.
const ITERACIONES = 60000;
const DURACION_SESION_DIAS = 7;
export const COOKIE = 'scl_sesion';

const aHex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
const deHex = (hex) => new Uint8Array(hex.match(/.{2}/g).map((h) => parseInt(h, 16)));

export async function hashClave(clave, salHex) {
  const sal = salHex ? deHex(salHex) : crypto.getRandomValues(new Uint8Array(16));
  const llave = await crypto.subtle.importKey('raw', new TextEncoder().encode(clave), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: sal, iterations: ITERACIONES }, llave, 256);
  return { hash: aHex(bits), sal: aHex(sal) };
}

function igualesSeguro(a, b) {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

export async function verificarClave(clave, hashGuardado, salHex) {
  const { hash } = await hashClave(clave, salHex);
  return igualesSeguro(hash, hashGuardado);
}

export async function crearSesion(db, usuarioId) {
  const token = aHex(crypto.getRandomValues(new Uint8Array(32)));
  const expira = new Date(Date.now() + DURACION_SESION_DIAS * 864e5).toISOString();
  await db.prepare('INSERT INTO sesiones (token, usuario_id, expira_en) VALUES (?, ?, ?)').bind(token, usuarioId, expira).run();
  return { token, expira };
}

export function cookieSesion(token, expira, request) {
  const seguro = new URL(request.url).protocol === 'https:' ? '; Secure' : '';
  return `${COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Expires=${new Date(expira).toUTCString()}${seguro}`;
}

export function cookieBorrar() {
  return `${COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`;
}

export function leerToken(request) {
  const c = request.headers.get('cookie') || '';
  const m = c.match(new RegExp(`(?:^|;\\s*)${COOKIE}=([a-f0-9]{64})`));
  return m ? m[1] : null;
}

export async function usuarioDeSesion(db, request) {
  const token = leerToken(request);
  if (!token) return null;
  const u = await db
    .prepare(
      `SELECT u.id, u.nombre, u.correo, u.rol, u.activo FROM sesiones s JOIN usuarios u ON u.id = s.usuario_id
       WHERE s.token = ? AND s.expira_en > ?`
    )
    .bind(token, new Date().toISOString())
    .first();
  if (!u || !u.activo) return null;
  return u;
}

export async function cerrarSesion(db, request) {
  const token = leerToken(request);
  if (token) await db.prepare('DELETE FROM sesiones WHERE token = ?').bind(token).run();
}
