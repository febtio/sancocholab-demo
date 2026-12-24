import { crearSesion, cookieSesion, cookieBorrar, verificarClave, hashClave, cerrarSesion } from '../auth.js';
import { capacidadesDe, ROLES } from '../permisos.js';
import { json, leerJson, invalido, ErrorApi, claveSegura, registrar } from '../util.js';
import { ipDe, limitar, revisarFallos, anotarFallo, olvidarFallos } from '../limites.js';

// Se usa cuando el correo no existe, para que la respuesta tarde lo mismo y no revele qué cuentas hay
const SAL_FALSA = '00'.repeat(16);

export const rutasAuth = [
  ['POST', '/auth/entrar', async ({ env, request }) => {
    const { correo, clave } = await leerJson(request);
    if (!correo || !clave) throw invalido('Escribe tu correo y tu contraseña.');
    const c = String(correo).trim().toLowerCase().slice(0, 200);
    const p = String(clave).slice(0, 200);
    const ip = ipDe(request);
    const reglas = [['entrar-cuenta-ip', `${c}|${ip}`, 6, 15], ['entrar-ip', ip, 30, 15]];
    await revisarFallos(env, reglas);
    const u = await env.DB.prepare('SELECT * FROM usuarios WHERE correo = ?').bind(c).first();
    const coincide = await verificarClave(p, u ? u.clave_hash : 'x'.repeat(64), u ? u.clave_sal : SAL_FALSA);
    if (!u || !u.activo || !coincide) {
      await anotarFallo(env, reglas);
      throw new ErrorApi(401, 'Correo o contraseña incorrectos.');
    }
    await olvidarFallos(env, reglas[0]);
    // limpiar sesiones vencidas
    await env.DB.prepare('DELETE FROM sesiones WHERE expira_en < ?').bind(new Date().toISOString()).run();
    const { token, expira } = await crearSesion(env.DB, u.id);
    return json(
      { usuario: { id: u.id, nombre: u.nombre, correo: u.correo, rol: u.rol } },
      200,
      { 'set-cookie': cookieSesion(token, expira, request) }
    );
  }],

  ['POST', '/auth/salir', async ({ env, request }) => {
    await cerrarSesion(env.DB, request);
    return json({ ok: true }, 200, { 'set-cookie': cookieBorrar(request) });
  }],

  ['GET', '/auth/yo', async ({ usuario }) => {
    if (!usuario) return { usuario: null };
    return {
      usuario,
      rol: { clave: usuario.rol, ...ROLES[usuario.rol] },
      capacidades: capacidadesDe(usuario.rol),
    };
  }],

  ['POST', '/auth/cambiar-clave', async ({ env, request, usuario }) => {
    const { actual, nueva } = await leerJson(request);
    await limitar(env, 'cambiar-clave', usuario.id, 8, 15);
    const u = await env.DB.prepare('SELECT * FROM usuarios WHERE id = ?').bind(usuario.id).first();
    if (!(await verificarClave(String(actual || ''), u.clave_hash, u.clave_sal))) throw invalido('La contraseña actual no coincide.');
    const n = claveSegura(nueva, 'nueva contraseña');
    if (n === String(actual)) throw invalido('La nueva contraseña debe ser distinta de la actual.');
    const { hash, sal } = await hashClave(n);
    await env.DB.prepare('UPDATE usuarios SET clave_hash = ?, clave_sal = ? WHERE id = ?').bind(hash, sal, usuario.id).run();
    // Cierra la sesión en todos los demás dispositivos y renueva la de este
    await env.DB.prepare('DELETE FROM sesiones WHERE usuario_id = ?').bind(usuario.id).run();
    const { token, expira } = await crearSesion(env.DB, usuario.id);
    await registrar(env.DB, 'usuario', usuario.id, 'cambió su contraseña', usuario.id);
    return json({ ok: true }, 200, { 'set-cookie': cookieSesion(token, expira, request) });
  }, { sesion: true }],
];
