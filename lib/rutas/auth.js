import { crearSesion, cookieSesion, cookieBorrar, verificarClave, hashClave, cerrarSesion } from '../auth.js';
import { capacidadesDe, ROLES } from '../permisos.js';
import { json, leerJson, invalido, ErrorApi, requerido } from '../util.js';

export const rutasAuth = [
  ['POST', '/auth/entrar', async ({ env, request }) => {
    const { correo, clave } = await leerJson(request);
    if (!correo || !clave) throw invalido('Escribe tu correo y tu contraseña.');
    const u = await env.DB.prepare('SELECT * FROM usuarios WHERE correo = ?').bind(String(correo).trim().toLowerCase()).first();
    const ok = u && u.activo && (await verificarClave(String(clave), u.clave_hash, u.clave_sal));
    if (!ok) throw new ErrorApi(401, 'Correo o contraseña incorrectos.');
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
    return json({ ok: true }, 200, { 'set-cookie': cookieBorrar() });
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
    const u = await env.DB.prepare('SELECT * FROM usuarios WHERE id = ?').bind(usuario.id).first();
    if (!(await verificarClave(String(actual || ''), u.clave_hash, u.clave_sal))) throw invalido('La contraseña actual no coincide.');
    const n = requerido(nueva, 'nueva contraseña', 200);
    if (n.length < 8) throw invalido('La nueva contraseña debe tener al menos 8 caracteres.');
    const { hash, sal } = await hashClave(n);
    await env.DB.prepare('UPDATE usuarios SET clave_hash = ?, clave_sal = ? WHERE id = ?').bind(hash, sal, usuario.id).run();
    return { ok: true };
  }, { sesion: true }],
];
