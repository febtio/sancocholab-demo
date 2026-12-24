import { leerJson, requerido, texto, invalido, prohibido, noEncontrado, registrar, json, correoValido, claveSegura } from '../util.js';
import { puede, puedeEditarOlla, puedeEditarProyecto, ROLES } from '../permisos.js';
import { guardarArchivo, borrarArchivo } from '../archivos.js';
import { hashClave } from '../auth.js';

function idYoutube(url) {
  const m = String(url || '').match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{11})/);
  return m ? m[1] : null;
}

export const rutasAdmin = [
  // ---------- Fotos y videos ----------
  ['POST', '/medios', async ({ env, request, usuario }) => {
    const f = await request.formData();
    const entidad = f.get('entidad');
    const entidadId = Number(f.get('entidad_id'));
    if (!['olla', 'proyecto'].includes(entidad) || !entidadId) throw invalido('Falta indicar a qué olla o proyecto pertenece.');
    if (entidad === 'olla') {
      const o = await env.DB.prepare('SELECT * FROM ollas WHERE id = ?').bind(entidadId).first();
      if (!o) throw noEncontrado('Olla');
      if (!puedeEditarOlla(usuario, o)) throw prohibido();
    } else {
      const p = await env.DB.prepare('SELECT * FROM proyectos WHERE id = ?').bind(entidadId).first();
      if (!p) throw noEncontrado('Proyecto');
      if (!puedeEditarProyecto(usuario, p)) throw prohibido();
    }
    const cuantas = await env.DB.prepare('SELECT COUNT(*) AS n FROM medios WHERE entidad = ? AND entidad_id = ?').bind(entidad, entidadId).first();
    if (cuantas.n >= 30) throw invalido('Ya hay 30 fotos o videos aquí. Escoge las mejores y borra alguna antes de subir más.');
    const tipo = f.get('tipo') === 'video' ? 'video' : 'foto';
    const descripcion = texto(f.get('descripcion'), 300);
    let archivoId = null;
    let urlVideo = null;
    if (tipo === 'video') {
      const vid = idYoutube(f.get('url_video'));
      if (!vid) throw invalido('Pega un enlace válido de YouTube.');
      urlVideo = `https://www.youtube-nocookie.com/embed/${vid}`;
    } else {
      if (f.get('autorizacion') !== 'si') throw invalido('Confirma que tienes autorización de las personas que aparecen (y de sus acudientes si son menores).');
      archivoId = await guardarArchivo(env, f.get('archivo'), { privado: true, usuarioId: usuario.id, soloImagen: true });
    }
    // Quien tiene rol de revisión publica directo; los demás quedan pendientes
    const estado = puede(usuario, 'medios.revisar') ? 'aprobado' : 'pendiente';
    const r = await env.DB.prepare(
      `INSERT INTO medios (entidad, entidad_id, tipo, archivo_id, url_video, descripcion, autorizacion_imagen, estado, subido_por) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).bind(entidad, entidadId, tipo, archivoId, urlVideo, descripcion, tipo === 'foto' ? 1 : 0, estado, usuario.id).run();
    if (estado === 'aprobado' && archivoId) await env.DB.prepare('UPDATE archivos SET privado = 0 WHERE id = ?').bind(archivoId).run();
    return json({ id: r.meta.last_row_id, estado }, 201);
  }, { capacidad: 'medios.subir' }],

  ['GET', '/medios/pendientes', async ({ env }) => {
    const r = await env.DB.prepare(
      `SELECT m.*, u.nombre AS subido_por_nombre,
        CASE m.entidad WHEN 'olla' THEN (SELECT nombre FROM ollas WHERE id = m.entidad_id) ELSE (SELECT titulo FROM proyectos WHERE id = m.entidad_id) END AS entidad_nombre
       FROM medios m LEFT JOIN usuarios u ON u.id = m.subido_por WHERE m.estado = 'pendiente' ORDER BY m.id`
    ).all();
    return { medios: r.results.map((m) => ({ ...m, url: m.archivo_id ? `/api/archivos/${m.archivo_id}` : null })) };
  }, { capacidad: 'medios.revisar' }],

  ['PUT', '/medios/:id/revision', async ({ env, params, request, usuario }) => {
    const m = await env.DB.prepare('SELECT * FROM medios WHERE id = ?').bind(params.id).first();
    if (!m) throw noEncontrado('Foto o video');
    const { decision } = await leerJson(request);
    if (!['aprobado', 'rechazado'].includes(decision)) throw invalido('Decisión inválida.');
    await env.DB.prepare('UPDATE medios SET estado = ? WHERE id = ?').bind(decision, m.id).run();
    if (m.archivo_id) await env.DB.prepare('UPDATE archivos SET privado = ? WHERE id = ?').bind(decision === 'aprobado' ? 0 : 1, m.archivo_id).run();
    await registrar(env.DB, m.entidad, m.entidad_id, `foto/video ${decision}`, usuario.id);
    return { ok: true };
  }, { capacidad: 'medios.revisar' }],

  ['DELETE', '/medios/:id', async ({ env, params, usuario }) => {
    const m = await env.DB.prepare('SELECT * FROM medios WHERE id = ?').bind(params.id).first();
    if (!m) throw noEncontrado('Foto o video');
    if (m.subido_por !== usuario.id && !puede(usuario, 'medios.revisar')) throw prohibido();
    await env.DB.prepare('DELETE FROM medios WHERE id = ?').bind(m.id).run();
    if (m.archivo_id) await borrarArchivo(env, m.archivo_id);
    return { ok: true };
  }, { sesion: true }],

  // ---------- Usuarios y roles (solo administración) ----------
  ['GET', '/roles', async () => ({ roles: ROLES }), { sesion: true }],

  ['GET', '/usuarios', async ({ env }) => {
    const r = await env.DB.prepare('SELECT id, nombre, correo, rol, activo, telefono, creado_en FROM usuarios ORDER BY activo DESC, nombre').all();
    return { usuarios: r.results, roles: ROLES };
  }, { capacidad: 'usuarios.gestionar' }],

  // Lista corta para escoger responsable de una olla
  ['GET', '/usuarios/responsables', async ({ env }) => {
    const r = await env.DB.prepare(`SELECT id, nombre, rol FROM usuarios WHERE activo = 1 AND rol IN ('responsable','coordinacion','admin') ORDER BY nombre`).all();
    return { usuarios: r.results };
  }, { capacidad: 'ollas.crear' }],

  ['POST', '/usuarios', async ({ env, request, usuario }) => {
    const b = await leerJson(request);
    const correo = requerido(b.correo, 'correo', 200).toLowerCase();
    if (!correoValido(correo)) throw invalido('Correo inválido.');
    if (!ROLES[b.rol]) throw invalido('Rol inválido.');
    const clave = claveSegura(b.clave, 'contraseña inicial');
    const existe = await env.DB.prepare('SELECT 1 FROM usuarios WHERE correo = ?').bind(correo).first();
    if (existe) throw invalido('Ya existe un usuario con ese correo.');
    const { hash, sal } = await hashClave(clave);
    const r = await env.DB.prepare('INSERT INTO usuarios (nombre, correo, rol, clave_hash, clave_sal, telefono) VALUES (?, ?, ?, ?, ?, ?)')
      .bind(requerido(b.nombre, 'nombre', 120), correo, b.rol, hash, sal, texto(b.telefono, 40)).run();
    await registrar(env.DB, 'usuario', r.meta.last_row_id, `creado con rol ${b.rol}`, usuario.id);
    return json({ id: r.meta.last_row_id }, 201);
  }, { capacidad: 'usuarios.gestionar' }],

  ['PUT', '/usuarios/:id', async ({ env, params, request, usuario }) => {
    const u = await env.DB.prepare('SELECT * FROM usuarios WHERE id = ?').bind(params.id).first();
    if (!u) throw noEncontrado('Usuario');
    const b = await leerJson(request);
    const rol = b.rol && ROLES[b.rol] ? b.rol : u.rol;
    const claveNueva = b.clave ? claveSegura(b.clave) : null;
    const activo = b.activo === undefined ? u.activo : b.activo ? 1 : 0;
    if (u.id === usuario.id && (rol !== 'admin' || !activo)) throw invalido('No puedes quitarte a ti mismo el rol de administración ni desactivarte.');
    await env.DB.prepare('UPDATE usuarios SET nombre = ?, rol = ?, activo = ?, telefono = ? WHERE id = ?')
      .bind(texto(b.nombre, 120) || u.nombre, rol, activo, texto(b.telefono, 40) ?? u.telefono, u.id).run();
    if (claveNueva) {
      const { hash, sal } = await hashClave(claveNueva);
      await env.DB.prepare('UPDATE usuarios SET clave_hash = ?, clave_sal = ? WHERE id = ?').bind(hash, sal, u.id).run();
      await env.DB.prepare('DELETE FROM sesiones WHERE usuario_id = ?').bind(u.id).run();
    }
    if (!activo) await env.DB.prepare('DELETE FROM sesiones WHERE usuario_id = ?').bind(u.id).run();
    await registrar(env.DB, 'usuario', u.id, `actualizado (rol ${rol}, ${activo ? 'activo' : 'inactivo'})`, usuario.id);
    return { ok: true };
  }, { capacidad: 'usuarios.gestionar' }],

  // ---------- Mensajes del formulario de contacto ----------
  ['GET', '/mensajes', async ({ env }) => {
    const r = await env.DB.prepare('SELECT * FROM mensajes ORDER BY atendido, id DESC LIMIT 200').all();
    return { mensajes: r.results };
  }, { capacidad: 'mensajes.ver' }],

  ['PUT', '/mensajes/:id', async ({ env, params, request }) => {
    const { atendido } = await leerJson(request);
    await env.DB.prepare('UPDATE mensajes SET atendido = ? WHERE id = ?').bind(atendido ? 1 : 0, params.id).run();
    return { ok: true };
  }, { capacidad: 'mensajes.ver' }],

  // Borrar un mensaje: al terminar de atenderlo o si la persona pide eliminar sus datos
  ['DELETE', '/mensajes/:id', async ({ env, params, usuario }) => {
    const r = await env.DB.prepare('DELETE FROM mensajes WHERE id = ?').bind(params.id).run();
    if (!r.meta.changes) throw noEncontrado('Mensaje');
    await registrar(env.DB, 'mensaje', Number(params.id), 'mensaje eliminado', usuario.id);
    return { ok: true };
  }, { capacidad: 'mensajes.ver' }],

  // ---------- Tablero: lo pendiente según el rol ----------
  ['GET', '/tablero', async ({ env, usuario }) => {
    const q = (sql, ...a) => env.DB.prepare(sql).bind(...a).first().then((r) => r.n);
    const t = { pendientes: [] };
    const add = (n, texto, enlace) => n && t.pendientes.push({ n, texto, enlace });
    if (puede(usuario, 'presupuestos.aprobar')) add(await q(`SELECT COUNT(*) n FROM ollas WHERE estado = 'presupuesto_enviado'`), 'presupuestos de ollas por aprobar', '/app/ollas?estado=presupuesto_enviado');
    if (puede(usuario, 'facturas.revisar')) add(await q(`SELECT COUNT(*) n FROM facturas f JOIN ollas o ON o.id = f.olla_id WHERE f.estado = 'pendiente' AND o.estado IN ('realizada','en_revision')`), 'facturas por revisar', '/app/ollas?estado=en_revision');
    if (puede(usuario, 'ollas.cerrar')) add(await q(`SELECT COUNT(*) n FROM ollas o WHERE estado = 'en_revision' AND NOT EXISTS (SELECT 1 FROM facturas f WHERE f.olla_id = o.id AND f.estado = 'pendiente')`), 'ollas listas para cerrar', '/app/ollas?estado=en_revision');
    if (puede(usuario, 'proyectos.revisar')) add(await q(`SELECT COUNT(*) n FROM proyectos WHERE estado = 'en_revision'`), 'proyectos por revisar', '/app/proyectos?todos=1');
    if (puede(usuario, 'medios.revisar')) add(await q(`SELECT COUNT(*) n FROM medios WHERE estado = 'pendiente'`), 'fotos o videos por aprobar', '/app/fotos');
    if (puede(usuario, 'mensajes.ver')) add(await q(`SELECT COUNT(*) n FROM mensajes WHERE atendido = 0`), 'mensajes sin atender', '/app/mensajes');
    if (puede(usuario, 'ollas.propias')) {
      add(await q(`SELECT COUNT(*) n FROM ollas WHERE responsable_id = ? AND estado = 'borrador' AND comentario_revision IS NOT NULL`, usuario.id), 'de tus ollas tienen el presupuesto devuelto con comentarios', '/app/ollas?estado=borrador');
      add(await q(`SELECT COUNT(*) n FROM facturas f JOIN ollas o ON o.id = f.olla_id WHERE o.responsable_id = ? AND f.estado = 'rechazada' AND o.estado != 'cerrada'`, usuario.id), 'de tus facturas fueron rechazadas', '/app/ollas');
    }
    add(await q(`SELECT COUNT(*) n FROM proyectos WHERE autor_id = ? AND estado = 'devuelto'`, usuario.id), 'de tus proyectos fueron devueltos con comentarios', '/app/proyectos');
    t.mis_ollas = puede(usuario, 'ollas.propias') || puede(usuario, 'ollas.ver_todas')
      ? (await env.DB.prepare(`SELECT id, nombre, fecha, estado FROM ollas ${puede(usuario, 'ollas.ver_todas') ? '' : 'WHERE responsable_id = ?'} ORDER BY fecha DESC LIMIT 5`).bind(...(puede(usuario, 'ollas.ver_todas') ? [] : [usuario.id])).all()).results
      : [];
    t.mis_proyectos = (await env.DB.prepare('SELECT id, titulo, estado FROM proyectos WHERE autor_id = ? ORDER BY actualizado_en DESC LIMIT 5').bind(usuario.id).all()).results;
    return t;
  }, { sesion: true }],
];
