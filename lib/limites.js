// Límites de uso guardados en D1: frenan robots, adivinadores de contraseñas y abuso del asistente.
// Si la tabla fallara, el sitio sigue funcionando (no se bloquea a nadie por un error nuestro).
import { ErrorApi } from './util.js';

export async function huella(t) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
}
export const ipDe = (request) => request.headers.get('cf-connecting-ip') || 'local';

async function leer(db, k) {
  const r = await db.prepare('SELECT n FROM limites WHERE clave = ? AND vence > ?').bind(k, Date.now()).first();
  return r ? r.n : 0;
}
async function sumar(db, k, minutos) {
  const ahora = Date.now();
  const r = await db.prepare(
    `INSERT INTO limites (clave, n, vence) VALUES (?1, 1, ?2)
     ON CONFLICT(clave) DO UPDATE SET n = CASE WHEN vence > ?3 THEN n + 1 ELSE 1 END, vence = CASE WHEN vence > ?3 THEN vence ELSE ?2 END
     RETURNING n`
  ).bind(k, ahora + minutos * 6e4, ahora).first();
  if (r.n === 1) await db.prepare('DELETE FROM limites WHERE vence < ?').bind(ahora).run();
  return r.n;
}
const demasiados = (min) => new ErrorApi(429, `Demasiados intentos. Espera ${min} minutos y vuelve a probar.`);

// Cuenta cada llamada y corta al pasar el máximo
export async function limitar(env, accion, quien, max, minutos) {
  let n = 0;
  try { n = await sumar(env.DB, await huella(`${accion}|${quien}`), minutos); } catch (e) { console.error('limites', e); }
  if (n > max) throw demasiados(minutos);
}
// Para la entrada: solo cuentan los intentos fallidos
export async function revisarFallos(env, reglas) {
  for (const [accion, quien, max, minutos] of reglas) {
    let n = 0;
    try { n = await leer(env.DB, await huella(`${accion}|${quien}`)); } catch (e) { console.error('limites', e); }
    if (n >= max) throw demasiados(minutos);
  }
}
export async function anotarFallo(env, reglas) {
  for (const [accion, quien, , minutos] of reglas) {
    try { await sumar(env.DB, await huella(`${accion}|${quien}`), minutos); } catch (e) { console.error('limites', e); }
  }
}
export async function olvidarFallos(env, [accion, quien]) {
  try { await env.DB.prepare('DELETE FROM limites WHERE clave = ?').bind(await huella(`${accion}|${quien}`)).run(); } catch {}
}
