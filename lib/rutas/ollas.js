import { leerJson, requerido, texto, entero, invalido, prohibido, noEncontrado, registrar, json, hoyBogota } from '../util.js';
import { limitar } from '../limites.js';
import { puede, puedeVerOlla, puedeEditarOlla } from '../permisos.js';
import { guardarArchivo, borrarArchivo } from '../archivos.js';
import { leerFactura } from '../ia.js';

export const ESTADOS_OLLA = {
  borrador: 'Borrador',
  presupuesto_enviado: 'Presupuesto por aprobar',
  presupuesto_aprobado: 'Presupuesto aprobado',
  realizada: 'Realizada',
  en_revision: 'Gastos en revisión',
  cerrada: 'Cerrada',
  cancelada: 'Cancelada',
};
const CATEGORIAS = ['Alimentos', 'Gas y combustible', 'Transporte', 'Utensilios', 'Logística', 'Otro'];
const TIPOS_FACTURA = ['factura_electronica', 'factura_papel', 'recibo', 'cuenta_cobro', 'otro'];
const ESTADOS_CON_FACTURAS = ['presupuesto_aprobado', 'realizada', 'en_revision'];

function fechaValida(v) {
  const f = requerido(v, 'fecha', 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(f) || Number.isNaN(Date.parse(f))) throw invalido('Escribe una fecha válida.');
  return f;
}

async function cargarOlla(env, id) {
  const o = await env.DB.prepare(
    `SELECT o.*, u.nombre AS responsable_nombre FROM ollas o JOIN usuarios u ON u.id = o.responsable_id WHERE o.id = ?`
  ).bind(id).first();
  if (!o) throw noEncontrado('Olla');
  return o;
}

async function totales(env, ollaId) {
  return env.DB.prepare(
    `SELECT
      (SELECT COALESCE(SUM(cantidad * valor_unitario),0) FROM presupuesto_items WHERE olla_id = ?1) AS presupuesto,
      (SELECT COALESCE(SUM(valor),0) FROM facturas WHERE olla_id = ?1 AND estado = 'aprobada') AS gastado_aprobado,
      (SELECT COALESCE(SUM(valor),0) FROM facturas WHERE olla_id = ?1 AND estado = 'pendiente') AS gastado_pendiente,
      (SELECT COUNT(*) FROM facturas WHERE olla_id = ?1 AND estado = 'pendiente') AS facturas_pendientes,
      (SELECT COUNT(*) FROM facturas WHERE olla_id = ?1 AND estado = 'aprobada') AS facturas_aprobadas,
      (SELECT COUNT(*) FROM facturas WHERE olla_id = ?1 AND estado = 'rechazada') AS facturas_rechazadas`
  ).bind(ollaId).first();
}

// Qué acciones puede hacer este usuario sobre esta olla ahora mismo
function accionesDisponibles(u, o, t) {
  const editor = puedeEditarOlla(u, o);
  const acc = [];
  if (o.estado === 'borrador' && editor) acc.push('editar', 'editar_presupuesto', 'enviar_presupuesto');
  if (o.estado === 'presupuesto_enviado' && puede(u, 'presupuestos.aprobar')) acc.push('aprobar_presupuesto', 'devolver_presupuesto');
  if (o.estado === 'presupuesto_aprobado' && editor) acc.push('marcar_realizada');
  if (ESTADOS_CON_FACTURAS.includes(o.estado) && editor) acc.push('subir_factura');
  if (['realizada', 'en_revision', 'cerrada'].includes(o.estado) && editor) acc.push('subir_foto');
  if (o.estado === 'realizada' && editor) acc.push('enviar_a_revision');
  if (['realizada', 'en_revision'].includes(o.estado) && puede(u, 'facturas.revisar')) acc.push('revisar_facturas');
  if (o.estado === 'en_revision' && puede(u, 'ollas.cerrar') && t.facturas_pendientes === 0 && t.facturas_aprobadas > 0) acc.push('cerrar');
  if (!['cerrada', 'cancelada'].includes(o.estado) && (u.rol === 'admin' || u.rol === 'coordinacion')) acc.push('cancelar');
  return acc;
}

async function cambiarEstado(env, o, nuevo, usuario, accion, comentario, extra = {}) {
  const sets = ['estado = ?', "actualizado_en = datetime('now')"];
  const args = [nuevo];
  for (const [k, v] of Object.entries(extra)) { sets.push(`${k} = ?`); args.push(v); }
  args.push(o.id, o.estado);
  const r = await env.DB.prepare(`UPDATE ollas SET ${sets.join(', ')} WHERE id = ? AND estado = ?`).bind(...args).run();
  if (!r.meta.changes) throw invalido('La olla cambió mientras tanto; recarga la página.');
  await registrar(env.DB, 'olla', o.id, accion, usuario.id, comentario);
}

export const rutasOllas = [
  ['GET', '/ollas', async ({ env, usuario, url }) => {
    const estado = url.searchParams.get('estado');
    let sql = `SELECT o.id, o.nombre, o.fecha, o.lugar, o.territorio, o.estado, o.platos_estimados, o.platos_servidos, o.responsable_id, u.nombre AS responsable_nombre,
      (SELECT COALESCE(SUM(cantidad * valor_unitario),0) FROM presupuesto_items p WHERE p.olla_id = o.id) AS presupuesto,
      (SELECT COALESCE(SUM(valor),0) FROM facturas f WHERE f.olla_id = o.id AND f.estado = 'aprobada') AS gastado_aprobado,
      (SELECT COUNT(*) FROM facturas f WHERE f.olla_id = o.id AND f.estado = 'pendiente') AS facturas_pendientes
      FROM ollas o JOIN usuarios u ON u.id = o.responsable_id WHERE 1=1`;
    const args = [];
    if (!puede(usuario, 'ollas.ver_todas')) { sql += ' AND o.responsable_id = ?'; args.push(usuario.id); }
    if (estado && ESTADOS_OLLA[estado]) { sql += ' AND o.estado = ?'; args.push(estado); }
    sql += ' ORDER BY o.fecha DESC, o.id DESC';
    const r = await env.DB.prepare(sql).bind(...args).all();
    return { ollas: r.results, estados: ESTADOS_OLLA, puede_crear: puede(usuario, 'ollas.crear') };
  }, { sesion: true }],

  ['POST', '/ollas', async ({ env, request, usuario }) => {
    const b = await leerJson(request);
    let responsable = usuario.id;
    if (b.responsable_id && (usuario.rol === 'admin' || usuario.rol === 'coordinacion')) responsable = entero(b.responsable_id, 'responsable');
    const fecha = fechaValida(b.fecha);
    const r = await env.DB.prepare(
      `INSERT INTO ollas (nombre, fecha, lugar, territorio, descripcion, platos_estimados, responsable_id) VALUES (?, ?, ?, ?, ?, ?, ?)`
    ).bind(requerido(b.nombre, 'nombre', 150), fecha, requerido(b.lugar, 'lugar', 200), texto(b.territorio, 150), texto(b.descripcion, 2000),
      entero(b.platos_estimados, 'platos estimados'), responsable).run();
    const id = r.meta.last_row_id;
    await registrar(env.DB, 'olla', id, 'creada', usuario.id);
    return json({ id }, 201);
  }, { capacidad: 'ollas.crear' }],

  ['GET', '/ollas/:id', async ({ env, params, usuario }) => {
    const o = await cargarOlla(env, params.id);
    if (!puedeVerOlla(usuario, o)) throw prohibido();
    const [items, facturas, medios, historial, t] = await Promise.all([
      env.DB.prepare('SELECT * FROM presupuesto_items WHERE olla_id = ? ORDER BY id').bind(o.id).all(),
      env.DB.prepare(
        `SELECT f.*, s.nombre AS subido_por_nombre, r.nombre AS revisado_por_nombre FROM facturas f
         LEFT JOIN usuarios s ON s.id = f.subido_por LEFT JOIN usuarios r ON r.id = f.revisado_por WHERE f.olla_id = ? ORDER BY f.id`
      ).bind(o.id).all(),
      env.DB.prepare(`SELECT * FROM medios WHERE entidad = 'olla' AND entidad_id = ? ORDER BY id`).bind(o.id).all(),
      env.DB.prepare(
        `SELECT h.*, u.nombre AS usuario_nombre FROM historial h LEFT JOIN usuarios u ON u.id = h.usuario_id
         WHERE (h.entidad = 'olla' AND h.entidad_id = ?1) OR (h.entidad = 'factura' AND h.entidad_id IN (SELECT id FROM facturas WHERE olla_id = ?1))
         ORDER BY h.id DESC LIMIT 50`
      ).bind(o.id).all(),
      totales(env, o.id),
    ]);
    return {
      olla: o,
      estado_nombre: ESTADOS_OLLA[o.estado],
      items: items.results,
      facturas: facturas.results.map((f) => ({ ...f, url: f.archivo_id ? `/api/archivos/${f.archivo_id}` : null, xml_url: f.xml_archivo_id ? `/api/archivos/${f.xml_archivo_id}` : null })),
      medios: medios.results.map((m) => ({ ...m, url: m.archivo_id ? `/api/archivos/${m.archivo_id}` : null })),
      historial: historial.results,
      totales: t,
      acciones: accionesDisponibles(usuario, o, t),
      categorias: CATEGORIAS,
      tipos_factura: TIPOS_FACTURA,
    };
  }, { sesion: true }],

  ['PUT', '/ollas/:id', async ({ env, params, request, usuario }) => {
    const o = await cargarOlla(env, params.id);
    if (!puedeEditarOlla(usuario, o)) throw prohibido();
    const b = await leerJson(request);
    if (o.estado === 'borrador') {
      await env.DB.prepare(
        `UPDATE ollas SET nombre = ?, fecha = ?, lugar = ?, territorio = ?, descripcion = ?, platos_estimados = ?, actualizado_en = datetime('now') WHERE id = ?`
      ).bind(requerido(b.nombre, 'nombre', 150), fechaValida(b.fecha), requerido(b.lugar, 'lugar', 200), texto(b.territorio, 150),
        texto(b.descripcion, 2000), entero(b.platos_estimados, 'platos estimados'), o.id).run();
    } else if (['realizada', 'en_revision'].includes(o.estado)) {
      await env.DB.prepare(`UPDATE ollas SET platos_servidos = ?, voluntarios = ?, descripcion = ?, actualizado_en = datetime('now') WHERE id = ?`)
        .bind(entero(b.platos_servidos, 'platos servidos', { requerido: true }), entero(b.voluntarios, 'voluntarios'), texto(b.descripcion, 2000) ?? o.descripcion, o.id).run();
    } else {
      throw invalido('En este estado la olla ya no se puede editar.');
    }
    await registrar(env.DB, 'olla', o.id, 'editada', usuario.id);
    return { ok: true };
  }, { sesion: true }],

  ['PUT', '/ollas/:id/presupuesto', async ({ env, params, request, usuario }) => {
    const o = await cargarOlla(env, params.id);
    if (!puedeEditarOlla(usuario, o)) throw prohibido();
    if (o.estado !== 'borrador') throw invalido('El presupuesto solo se edita mientras la olla está en borrador.');
    const { items } = await leerJson(request);
    if (!Array.isArray(items) || items.length > 60) throw invalido('Lista de ítems inválida.');
    const stmts = [env.DB.prepare('DELETE FROM presupuesto_items WHERE olla_id = ?').bind(o.id)];
    for (const it of items) {
      const cat = CATEGORIAS.includes(it.categoria) ? it.categoria : 'Otro';
      const cant = Number(it.cantidad);
      if (!Number.isFinite(cant) || cant <= 0) throw invalido('Cada ítem necesita una cantidad mayor que cero.');
      stmts.push(env.DB.prepare('INSERT INTO presupuesto_items (olla_id, concepto, categoria, cantidad, valor_unitario) VALUES (?, ?, ?, ?, ?)')
        .bind(o.id, requerido(it.concepto, 'concepto', 200), cat, cant, entero(it.valor_unitario, 'valor unitario', { requerido: true })));
    }
    await env.DB.batch(stmts);
    return { ok: true, total: await totales(env, o.id) };
  }, { sesion: true }],

  ['POST', '/ollas/:id/accion', async ({ env, params, request, usuario }) => {
    const o = await cargarOlla(env, params.id);
    if (!puedeVerOlla(usuario, o)) throw prohibido();
    const b = await leerJson(request);
    const t = await totales(env, o.id);
    const disponibles = accionesDisponibles(usuario, o, t);
    const accion = b.accion;
    if (!disponibles.includes(accion)) throw invalido('Esa acción no está disponible para tu rol en el estado actual de la olla.');
    const comentario = texto(b.comentario, 1000);

    switch (accion) {
      case 'enviar_presupuesto':
        if (!t.presupuesto) throw invalido('Agrega al menos un ítem al presupuesto antes de enviarlo.');
        await cambiarEstado(env, o, 'presupuesto_enviado', usuario, 'presupuesto enviado', comentario, { comentario_revision: null });
        break;
      case 'aprobar_presupuesto':
        await cambiarEstado(env, o, 'presupuesto_aprobado', usuario, 'presupuesto aprobado', comentario, { aprobado_por: usuario.id, comentario_revision: comentario });
        break;
      case 'devolver_presupuesto':
        if (!comentario) throw invalido('Escribe por qué devuelves el presupuesto, para que el responsable sepa qué corregir.');
        await cambiarEstado(env, o, 'borrador', usuario, 'presupuesto devuelto', comentario, { comentario_revision: comentario });
        break;
      case 'marcar_realizada': {
        if (o.fecha > hoyBogota()) throw invalido('La fecha de esta olla aún no llega. Podrás marcarla como realizada ese día.');
        const platos = entero(b.platos_servidos, 'platos servidos', { requerido: true });
        await cambiarEstado(env, o, 'realizada', usuario, 'olla realizada', comentario, { platos_servidos: platos, voluntarios: entero(b.voluntarios, 'voluntarios') });
        break;
      }
      case 'enviar_a_revision':
        if (t.facturas_pendientes + t.facturas_aprobadas === 0) throw invalido('Sube al menos una factura antes de enviar los gastos a revisión.');
        await cambiarEstado(env, o, 'en_revision', usuario, 'gastos enviados a revisión', comentario);
        break;
      case 'cerrar':
        await cambiarEstado(env, o, 'cerrada', usuario, 'olla cerrada', comentario, { cerrado_por: usuario.id });
        break;
      case 'cancelar':
        if (!comentario) throw invalido('Escribe el motivo de la cancelación.');
        await cambiarEstado(env, o, 'cancelada', usuario, 'olla cancelada', comentario, { comentario_revision: comentario });
        break;
      default:
        throw invalido('Acción desconocida.');
    }
    return { ok: true };
  }, { sesion: true }],

  // Subir factura (multipart): archivo (foto/PDF), xml (opcional) y campos
  ['POST', '/ollas/:id/facturas', async ({ env, params, request, usuario }) => {
    const o = await cargarOlla(env, params.id);
    if (!puedeEditarOlla(usuario, o)) throw prohibido();
    if (!ESTADOS_CON_FACTURAS.includes(o.estado)) throw invalido('Solo se suben facturas con el presupuesto aprobado y antes del cierre.');
    const f = await request.formData();
    const tipo = TIPOS_FACTURA.includes(f.get('tipo')) ? f.get('tipo') : 'otro';
    const categoria = CATEGORIAS.includes(f.get('categoria')) ? f.get('categoria') : 'Otro';
    const valor = entero(f.get('valor'), 'valor', { requerido: true, min: 1 });
    const archivo = f.get('archivo');
    if (!archivo || typeof archivo === 'string') throw invalido('Adjunta la foto o el PDF de la factura.');
    const archivoId = await guardarArchivo(env, archivo, { privado: true, usuarioId: usuario.id });
    let xmlId = null;
    const xml = f.get('xml');
    if (xml && typeof xml !== 'string' && xml.size) xmlId = await guardarArchivo(env, xml, { privado: true, usuarioId: usuario.id });
    const r = await env.DB.prepare(
      `INSERT INTO facturas (olla_id, tipo, proveedor, nit, numero, fecha, concepto, categoria, valor, archivo_id, xml_archivo_id, subido_por)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).bind(o.id, tipo, requerido(f.get('proveedor'), 'proveedor', 200), texto(f.get('nit'), 30), texto(f.get('numero'), 60), texto(f.get('fecha'), 10),
      texto(f.get('concepto'), 300), categoria, valor, archivoId, xmlId, usuario.id).run();
    await registrar(env.DB, 'factura', r.meta.last_row_id, 'factura subida', usuario.id);
    return json({ id: r.meta.last_row_id }, 201);
  }, { sesion: true }],

  ['PUT', '/facturas/:id/revision', async ({ env, params, request, usuario }) => {
    const fa = await env.DB.prepare('SELECT f.*, o.estado AS olla_estado FROM facturas f JOIN ollas o ON o.id = f.olla_id WHERE f.id = ?').bind(params.id).first();
    if (!fa) throw noEncontrado('Factura');
    if (!['realizada', 'en_revision'].includes(fa.olla_estado)) throw invalido('Las facturas se revisan cuando la olla ya se realizó y antes del cierre.');
    const { decision, comentario } = await leerJson(request);
    if (!['aprobada', 'rechazada', 'pendiente'].includes(decision)) throw invalido('Decisión inválida.');
    const c = texto(comentario, 1000);
    if (decision === 'rechazada' && !c) throw invalido('Escribe por qué rechazas la factura.');
    await env.DB.prepare(`UPDATE facturas SET estado = ?, comentario_revision = ?, revisado_por = ?, revisado_en = datetime('now') WHERE id = ?`)
      .bind(decision, c, usuario.id, fa.id).run();
    await registrar(env.DB, 'factura', fa.id, `factura ${decision}`, usuario.id, c);
    return { ok: true };
  }, { capacidad: 'facturas.revisar' }],

  ['DELETE', '/facturas/:id', async ({ env, params, usuario }) => {
    const fa = await env.DB.prepare('SELECT f.*, o.responsable_id, o.estado AS olla_estado FROM facturas f JOIN ollas o ON o.id = f.olla_id WHERE f.id = ?').bind(params.id).first();
    if (!fa) throw noEncontrado('Factura');
    if (!puedeEditarOlla(usuario, { responsable_id: fa.responsable_id })) throw prohibido();
    if (fa.estado === 'aprobada' || fa.olla_estado === 'cerrada') throw invalido('Una factura aprobada o de una olla cerrada no se puede borrar.');
    await env.DB.prepare('DELETE FROM facturas WHERE id = ?').bind(fa.id).run();
    if (fa.archivo_id) await borrarArchivo(env, fa.archivo_id);
    if (fa.xml_archivo_id) await borrarArchivo(env, fa.xml_archivo_id);
    await registrar(env.DB, 'olla', fa.olla_id, 'factura eliminada', usuario.id, `${fa.proveedor} — $${fa.valor}`);
    return { ok: true };
  }, { sesion: true }],

  // IA: leer una factura desde la foto (no guarda nada; solo propone los campos)
  ['POST', '/ia/leer-factura', async ({ env, request, usuario }) => {
    await limitar(env, 'ia', usuario.id, 40, 60);
    const f = await request.formData();
    const a = f.get('archivo');
    if (!a || typeof a === 'string') throw invalido('Adjunta la foto de la factura.');
    if (!/^image\/(jpeg|png|webp)$/.test(a.type)) return { modo: 'no_aplica', aviso: 'La lectura automática funciona con fotos (JPG, PNG o WEBP).' };
    if (a.size > 4_000_000) throw invalido('La foto es muy pesada para leerla.');
    try {
      return await leerFactura(env, await a.arrayBuffer(), a.type);
    } catch (e) {
      console.error('leer-factura', e);
      return { modo: 'error', aviso: 'No se pudo leer la factura automáticamente; llena los campos a mano.' };
    }
  }, { sesion: true }],

  // Reporte de gastos (para tesorería y contador)
  ['GET', '/reportes/gastos', async ({ env, url }) => {
    const r = await env.DB.prepare(
      `SELECT o.id, o.nombre, o.fecha, o.estado, o.platos_servidos, u.nombre AS responsable,
        (SELECT COALESCE(SUM(cantidad * valor_unitario),0) FROM presupuesto_items p WHERE p.olla_id = o.id) AS presupuesto,
        (SELECT COALESCE(SUM(valor),0) FROM facturas f WHERE f.olla_id = o.id AND f.estado = 'aprobada') AS gastado
       FROM ollas o JOIN usuarios u ON u.id = o.responsable_id WHERE o.estado != 'cancelada' ORDER BY o.fecha DESC`
    ).all();
    const porCategoria = await env.DB.prepare(
      `SELECT categoria, SUM(valor) AS total FROM facturas WHERE estado = 'aprobada' GROUP BY categoria ORDER BY total DESC`
    ).all();
    if (url.searchParams.get('formato') === 'csv') {
      const fx = await env.DB.prepare(
        `SELECT o.nombre AS olla, o.fecha AS fecha_olla, f.tipo, f.proveedor, f.nit, f.numero, f.fecha, f.concepto, f.categoria, f.valor, f.estado, f.comentario_revision
         FROM facturas f JOIN ollas o ON o.id = f.olla_id ORDER BY o.fecha, f.id`
      ).all();
      const cols = ['olla', 'fecha_olla', 'tipo', 'proveedor', 'nit', 'numero', 'fecha', 'concepto', 'categoria', 'valor', 'estado', 'comentario_revision'];
      // Un texto que empieza por = + - @ Excel lo ejecutaría como fórmula: se le antepone un apóstrofo
      const esc = (v) => {
        if (v === null || v === undefined) return '';
        let t = String(v);
        if (typeof v !== 'number' && /^[=+\-@\t\r]/.test(t)) t = "'" + t;
        return /[",;\n\r]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
      };
      const csv = '﻿' + [cols.join(';'), ...fx.results.map((row) => cols.map((c) => esc(row[c])).join(';'))].join('\n');
      return new Response(csv, {
        headers: { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': 'attachment; filename="sancocholab-facturas.csv"' },
      });
    }
    return { ollas: r.results, por_categoria: porCategoria.results, estados: ESTADOS_OLLA };
  }, { capacidad: 'reportes.ver' }],
];
