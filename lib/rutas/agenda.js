// Agenda: eventos y noticias de la fundación + ollas realizadas (se suman solas a "Lo que ha pasado")
import { leerJson, requerido, texto, invalido, noEncontrado, registrar } from '../util.js';
import { guardarArchivo, borrarArchivo } from '../archivos.js';

// Hora actual en Colombia (UTC-5, sin horario de verano) en formato 'AAAA-MM-DDTHH:MM'
const ahoraBogota = () => new Date(Date.now() - 5 * 36e5).toISOString().slice(0, 16);
const FECHA = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;
const fotoUrl = (id) => (id ? `/api/archivos/${id}` : null);
const limpiar = (p) => ({ ...p, foto: fotoUrl(p.foto_archivo_id) });

export async function proximoEvento(db) {
  const p = await db.prepare(
    `SELECT id, titulo, titulo_en, fecha_inicio, fecha_fin, lugar FROM publicaciones
     WHERE publicado = 1 AND tipo = 'evento' AND COALESCE(fecha_fin, fecha_inicio) >= ? ORDER BY fecha_inicio LIMIT 1`
  ).bind(ahoraBogota()).first();
  return p || null;
}

function datos(b) {
  const tipo = b.tipo === 'noticia' ? 'noticia' : 'evento';
  const fecha_inicio = String(b.fecha_inicio || '').slice(0, 16);
  if (!FECHA.test(fecha_inicio)) throw invalido('Escribe la fecha y la hora.');
  const fecha_fin = b.fecha_fin ? String(b.fecha_fin).slice(0, 16) : null;
  if (fecha_fin && (!FECHA.test(fecha_fin) || fecha_fin < fecha_inicio)) throw invalido('La hora de fin debe ser después del inicio.');
  return {
    tipo,
    titulo: requerido(b.titulo, 'título', 160),
    titulo_en: texto(b.titulo_en, 160),
    resumen: texto(b.resumen, 600),
    resumen_en: texto(b.resumen_en, 600),
    fecha_inicio,
    fecha_fin: tipo === 'evento' ? fecha_fin : null,
    lugar: tipo === 'evento' ? texto(b.lugar, 200) : null,
    publicado: b.publicado === false || b.publicado === 0 || b.publicado === '0' ? 0 : 1,
  };
}

// Archivo .ics para "Agregar a mi calendario"
function ics(p) {
  const utc = (f) => new Date(f + ':00-05:00').toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const esc = (t) => String(t || '').replace(/([,;\\])/g, '\\$1').replace(/\n/g, '\\n');
  const fin = p.fecha_fin || new Date(new Date(p.fecha_inicio + ':00-05:00').getTime() + 2 * 36e5 - 5 * 36e5).toISOString().slice(0, 16);
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//SancochoLab//Agenda//ES', 'CALSCALE:GREGORIAN', 'BEGIN:VEVENT',
    `UID:evento-${p.id}@sancocholab`, `DTSTAMP:${utc(ahoraBogota())}`, `DTSTART:${utc(p.fecha_inicio)}`, `DTEND:${utc(fin)}`,
    `SUMMARY:${esc(p.titulo)}`, `DESCRIPTION:${esc(p.resumen)}`, `LOCATION:${esc(p.lugar)}`, 'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n');
}

export const rutasAgenda = [
  // ------------------------------------------------------------ Público
  ['GET', '/publico/agenda', async ({ env }) => {
    const ahora = ahoraBogota();
    const [pubs, ollas] = await Promise.all([
      env.DB.prepare(`SELECT id, tipo, titulo, titulo_en, resumen, resumen_en, fecha_inicio, fecha_fin, lugar, foto_archivo_id FROM publicaciones WHERE publicado = 1 ORDER BY fecha_inicio`).all(),
      env.DB.prepare(`SELECT id, nombre, fecha, lugar, platos_servidos, voluntarios FROM ollas WHERE estado IN ('realizada','en_revision','cerrada') AND fecha <= ?`).bind(ahora.slice(0, 10)).all(),
    ]);
    const proximos = [], pasado = [];
    for (const p of pubs.results.map(limpiar)) {
      if (p.tipo === 'evento' && (p.fecha_fin || p.fecha_inicio) >= ahora) proximos.push(p);
      else pasado.push(p);
    }
    for (const o of ollas.results) {
      pasado.push({ id: 'olla-' + o.id, tipo: 'olla', titulo: o.nombre, fecha_inicio: o.fecha + 'T12:00', lugar: o.lugar,
        platos: o.platos_servidos, voluntarios: o.voluntarios });
    }
    pasado.sort((a, b) => (a.fecha_inicio < b.fecha_inicio ? 1 : -1));
    return { proximos, pasado };
  }],

  ['GET', '/publico/agenda/:id/calendario', async ({ env, params }) => {
    const p = await env.DB.prepare(`SELECT * FROM publicaciones WHERE id = ? AND publicado = 1 AND tipo = 'evento'`).bind(Number(params.id)).first();
    if (!p) throw noEncontrado('Evento');
    return new Response(ics(p), { headers: {
      'content-type': 'text/calendar; charset=utf-8',
      'content-disposition': `attachment; filename="sancocholab-evento-${p.id}.ics"`,
      'cache-control': 'public, max-age=300',
    } });
  }],

  // ------------------------------------------------------------ Área de miembros
  ['GET', '/agenda', async ({ env }) => {
    const r = await env.DB.prepare(`SELECT * FROM publicaciones ORDER BY fecha_inicio DESC`).all();
    return { publicaciones: r.results.map(limpiar), ahora: ahoraBogota() };
  }, { capacidad: 'agenda.gestionar' }],

  ['POST', '/agenda', async ({ env, request, usuario }) => {
    const d = datos(await leerJson(request));
    const r = await env.DB.prepare(
      `INSERT INTO publicaciones (tipo, titulo, titulo_en, resumen, resumen_en, fecha_inicio, fecha_fin, lugar, publicado, creado_por) VALUES (?,?,?,?,?,?,?,?,?,?)`
    ).bind(d.tipo, d.titulo, d.titulo_en, d.resumen, d.resumen_en, d.fecha_inicio, d.fecha_fin, d.lugar, d.publicado, usuario.id).run();
    const id = r.meta.last_row_id;
    await registrar(env.DB, 'publicacion', id, 'creada', usuario.id);
    return { ok: true, id };
  }, { capacidad: 'agenda.gestionar' }],

  ['PUT', '/agenda/:id', async ({ env, params, request, usuario }) => {
    const id = Number(params.id);
    if (!(await env.DB.prepare('SELECT id FROM publicaciones WHERE id = ?').bind(id).first())) throw noEncontrado('Publicación');
    const d = datos(await leerJson(request));
    await env.DB.prepare(
      `UPDATE publicaciones SET tipo=?, titulo=?, titulo_en=?, resumen=?, resumen_en=?, fecha_inicio=?, fecha_fin=?, lugar=?, publicado=?, actualizado_en=datetime('now') WHERE id=?`
    ).bind(d.tipo, d.titulo, d.titulo_en, d.resumen, d.resumen_en, d.fecha_inicio, d.fecha_fin, d.lugar, d.publicado, id).run();
    // la foto de un borrador no queda abierta al público
    await env.DB.prepare('UPDATE archivos SET privado = ? WHERE id = (SELECT foto_archivo_id FROM publicaciones WHERE id = ?)').bind(d.publicado ? 0 : 1, id).run();
    await registrar(env.DB, 'publicacion', id, 'editada', usuario.id);
    return { ok: true };
  }, { capacidad: 'agenda.gestionar' }],

  ['DELETE', '/agenda/:id', async ({ env, params, usuario }) => {
    const p = await env.DB.prepare('SELECT id, foto_archivo_id FROM publicaciones WHERE id = ?').bind(Number(params.id)).first();
    if (!p) throw noEncontrado('Publicación');
    await env.DB.prepare('DELETE FROM publicaciones WHERE id = ?').bind(p.id).run();
    if (p.foto_archivo_id) await borrarArchivo(env, p.foto_archivo_id);
    await registrar(env.DB, 'publicacion', p.id, 'eliminada', usuario.id);
    return { ok: true };
  }, { capacidad: 'agenda.gestionar' }],

  ['POST', '/agenda/:id/foto', async ({ env, params, request, usuario }) => {
    const p = await env.DB.prepare('SELECT id, publicado, foto_archivo_id FROM publicaciones WHERE id = ?').bind(Number(params.id)).first();
    if (!p) throw noEncontrado('Publicación');
    const f = await request.formData();
    if (f.get('autorizacion') !== 'si') throw invalido('Confirma que tienes autorización de las personas que aparecen en la foto.');
    const id = await guardarArchivo(env, f.get('archivo'), { privado: !p.publicado, usuarioId: usuario.id, soloImagen: true });
    await env.DB.prepare(`UPDATE publicaciones SET foto_archivo_id = ?, actualizado_en = datetime('now') WHERE id = ?`).bind(id, p.id).run();
    if (p.foto_archivo_id) await borrarArchivo(env, p.foto_archivo_id);
    return { ok: true, foto: fotoUrl(id) };
  }, { capacidad: 'agenda.gestionar' }],
];
