// Contraseñas con PBKDF2-SHA256 (WebCrypto) y sesiones guardadas en D1.
const ITERACIONES = 60000;
// La sesión dura mientras haya actividad: se cierra tras 60 min sin uso, al cerrar sesión o al cerrar el navegador.
export const INACTIVIDAD_MIN = 60;
const MAXIMO_HORAS = 12; // aunque haya actividad, se vuelve a pedir la contraseña cada 12 h
export const COOKIE = 'scl_sesion';

const aHex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
async function huellaToken(token) {
  return aHex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token)));
}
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
  const expira = new Date(Date.now() + INACTIVIDAD_MIN * 6e4).toISOString();
  await db.prepare('INSERT INTO sesiones (token, usuario_id, expira_en) VALUES (?, ?, ?)').bind(await huellaToken(token), usuarioId, expira).run(); // en la base solo queda la huella
  return { token, expira };
}

export function cookieSesion(token, expira, request) {
  const seguro = new URL(request.url).protocol === 'https:' ? '; Secure' : '';
  // Sin Expires: es una cookie de sesión y el navegador la borra al cerrarse.
  return `${COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax${seguro}`;
}

export function cookieBorrar(request) {
  const seguro = new URL(request.url).protocol === 'https:' ? '; Secure' : '';
  return `${COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${seguro}`;
}

export function leerToken(request) {
  const c = request.headers.get('cookie') || '';
  const m = c.match(new RegExp(`(?:^|;\\s*)${COOKIE}=([a-f0-9]{64})`));
  return m ? m[1] : null;
}

export async function usuarioDeSesion(db, request) {
  const crudo = leerToken(request);
  if (!crudo) return null;
  const token = await huellaToken(crudo);
  const u = await db
    .prepare(
      `SELECT u.id, u.nombre, u.correo, u.rol, u.activo, s.expira_en FROM sesiones s JOIN usuarios u ON u.id = s.usuario_id
       WHERE s.token = ? AND s.expira_en > ? AND s.creado_en > datetime('now', '-${MAXIMO_HORAS} hours')`
    )
    .bind(token, new Date().toISOString())
    .first();
  if (!u || !u.activo) return null;
  // Actividad: extiende la sesión otros 60 min (como mucho una escritura cada 5 min)
  const ahora = Date.now();
  const resta = new Date(u.expira_en).getTime() - ahora;
  if (resta < (INACTIVIDAD_MIN - 5) * 6e4 || resta > INACTIVIDAD_MIN * 6e4) {
    await db.prepare('UPDATE sesiones SET expira_en = ? WHERE token = ?').bind(new Date(ahora + INACTIVIDAD_MIN * 6e4).toISOString(), token).run();
  }
  delete u.expira_en;
  return u;
}

export async function cerrarSesion(db, request) {
  const token = leerToken(request);
  if (token) await db.prepare('DELETE FROM sesiones WHERE token = ?').bind(await huellaToken(token)).run();
}
