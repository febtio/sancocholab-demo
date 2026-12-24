import { leerJson, requerido, texto, invalido, prohibido, noEncontrado, registrar, json } from '../util.js';
import { puede, puedeEditarProyecto } from '../permisos.js';
import { guardarArchivo, borrarArchivo } from '../archivos.js';
import { redactarProyecto } from '../ia.js';
import { limitar } from '../limites.js';

// Lo que se ve en público (portada y fotos aprobadas) solo está abierto mientras el proyecto está publicado
async function visibilidad(env, p, publico) {
  const v = publico ? 0 : 1;
  await env.DB.batch([
    env.DB.prepare('UPDATE archivos SET privado = ? WHERE id = (SELECT portada_archivo_id FROM proyectos WHERE id = ?)').bind(v, p.id),
    env.DB.prepare(`UPDATE archivos SET privado = ? WHERE id IN (SELECT archivo_id FROM medios WHERE entidad = 'proyecto' AND entidad_id = ? AND estado = 'aprobado' AND archivo_id IS NOT NULL)`).bind(v, p.id),
  ]);
}

export const TEMAS = ['Ollas comunitarias', 'Formación', 'Juventudes', 'Arte y cultura', 'Medio ambiente', 'Huerta', 'Voluntariado'];
export const ESTADOS_PROYECTO = { borrador: 'Borrador', en_revision: 'En revisión', publicado: 'Publicado', devuelto: 'Devuelto', archivado: 'Archivado' };

async function cargar(env, id) {
  const p = await env.DB.prepare('SELECT p.*, u.nombre AS autor_nombre FROM proyectos p LEFT JOIN usuarios u ON u.id = p.autor_id WHERE p.id = ?').bind(id).first();
  if (!p) throw noEncontrado('Proyecto');
  return p;
}

function campos(b) {
  return {
    titulo: requerido(b.titulo, 'título', 150),
    resumen: texto(b.resumen, 300),
    descripcion: texto(b.descripcion, 5000),
    territorio: texto(b.territorio, 150),
    beneficiarios: texto(b.beneficiarios, 200),
    tema: TEMAS.includes(b.tema) ? b.tema : 'Juventudes',
    anio: texto(b.anio, 20),
    enlace_externo: (() => {
      const e = texto(b.enlace_externo, 300);
      if (e && !/^https:\/\//.test(e)) throw invalido('El enlace debe empezar por https://');
      return e;
    })(),
  };
}

function acciones(u, p) {
  const autor = p.autor_id === u.id;
  const revisor = puede(u, 'proyectos.revisar');
  const a = [];
  if ((autor || revisor) && ['borrador', 'devuelto', 'publicado'].includes(p.estado)) a.push('editar');
  if ((autor || revisor) && ['borrador', 'devuelto'].includes(p.estado)) a.push('enviar');
  if (revisor && ['en_revision', 'borrador', 'devuelto'].includes(p.estado)) a.push('publicar');
  if (revisor && p.estado === 'en_revision') a.push('devolver');
  if (revisor && p.estado === 'publicado') a.push('archivar');
  return a;
}

export const rutasProyectos = [
  ['GET', '/proyectos', async ({ env, usuario, url }) => {
    const todos = url.searchParams.get('todos') === '1' && puede(usuario, 'proyectos.revisar');
    const r = await env.DB.prepare(
      `SELECT p.id, p.titulo, p.tema, p.anio, p.estado, p.actualizado_en, p.portada_archivo_id, u.nombre AS autor_nombre
       FROM proyectos p LEFT JOIN usuarios u ON u.id = p.autor_id ${todos ? '' : 'WHERE p.autor_id = ?'} ORDER BY p.actualizado_en DESC`
    ).bind(...(todos ? [] : [usuario.id])).all();
    return { proyectos: r.results, estados: ESTADOS_PROYECTO, temas: TEMAS, puede_revisar: puede(usuario, 'proyectos.revisar') };
  }, { capacidad: 'proyectos.propios' }],

  ['POST', '/proyectos', async ({ env, request, usuario }) => {
    const c = campos(await leerJson(request));
    const r = await env.DB.prepare(
      `INSERT INTO proyectos (titulo, resumen, descripcion, territorio, beneficiarios, tema, anio, enlace_externo, autor_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).bind(c.titulo, c.resumen, c.descripcion, c.territorio, c.beneficiarios, c.tema, c.anio, c.enlace_externo, usuario.id).run();
    await registrar(env.DB, 'proyecto', r.meta.last_row_id, 'creado', usuario.id);
    return json({ id: r.meta.last_row_id }, 201);
  }, { capacidad: 'proyectos.propios' }],

  ['GET', '/proyectos/:id', async ({ env, params, usuario }) => {
    const p = await cargar(env, params.id);
    if (!puedeEditarProyecto(usuario, p)) throw prohibido();
    const [medios, historial] = await Promise.all([
      env.DB.prepare(`SELECT * FROM medios WHERE entidad = 'proyecto' AND entidad_id = ? ORDER BY id`).bind(p.id).all(),
      env.DB.prepare(`SELECT h.*, u.nombre AS usuario_nombre FROM historial h LEFT JOIN usuarios u ON u.id = h.usuario_id WHERE h.entidad = 'proyecto' AND h.entidad_id = ? ORDER BY h.id DESC LIMIT 30`).bind(p.id).all(),
    ]);
    return {
      proyecto: { ...p, portada: p.portada_archivo_id ? `/api/archivos/${p.portada_archivo_id}` : null },
      estado_nombre: ESTADOS_PROYECTO[p.estado],
      medios: medios.results.map((m) => ({ ...m, url: m.archivo_id ? `/api/archivos/${m.archivo_id}` : null })),
      historial: historial.results,
      acciones: acciones(usuario, p),
      temas: TEMAS,
    };
  }, { sesion: true }],

  ['PUT', '/proyectos/:id', async ({ env, params, request, usuario }) => {
    const p = await cargar(env, params.id);
    if (!acciones(usuario, p).includes('editar')) throw prohibido();
    const c = campos(await leerJson(request));
    // Si el autor (sin rol de revisión) edita algo ya publicado, vuelve a revisión para cuidar la calidad
    const vuelveARevision = p.estado === 'publicado' && !puede(usuario, 'proyectos.revisar');
    await env.DB.prepare(
      `UPDATE proyectos SET titulo = ?, resumen = ?, descripcion = ?, territorio = ?, beneficiarios = ?, tema = ?, anio = ?, enlace_externo = ?,
       estado = ?, actualizado_en = datetime('now') WHERE id = ?`
    ).bind(c.titulo, c.resumen, c.descripcion, c.territorio, c.beneficiarios, c.tema, c.anio, c.enlace_externo, vuelveARevision ? 'en_revision' : p.estado, p.id).run();
    if (vuelveARevision) await visibilidad(env, p, false);
    await registrar(env.DB, 'proyecto', p.id, vuelveARevision ? 'editado (vuelve a revisión)' : 'editado', usuario.id);
    return { ok: true, estado: vuelveARevision ? 'en_revision' : p.estado };
  }, { sesion: true }],

  ['POST', '/proyectos/:id/accion', async ({ env, params, request, usuario }) => {
    const p = await cargar(env, params.id);
    const { accion, comentario } = await leerJson(request);
    if (!acciones(usuario, p).includes(accion)) throw invalido('Esa acción no está disponible.');
    const c = texto(comentario, 1000);
    const destinos = { enviar: 'en_revision', publicar: 'publicado', devolver: 'devuelto', archivar: 'archivado' };
    if (accion === 'devolver' && !c) throw invalido('Escribe qué debe corregir el autor.');
    if (accion === 'publicar' && !p.resumen) throw invalido('Antes de publicar, el proyecto necesita un resumen.');
    await env.DB.prepare(`UPDATE proyectos SET estado = ?, comentario_revision = ?, actualizado_en = datetime('now') WHERE id = ?`)
      .bind(destinos[accion], accion === 'devolver' ? c : null, p.id).run();
    await visibilidad(env, p, accion === 'publicar');
    await registrar(env.DB, 'proyecto', p.id, { enviar: 'enviado a revisión', publicar: 'publicado', devolver: 'devuelto', archivar: 'archivado' }[accion], usuario.id, c);
    return { ok: true };
  }, { sesion: true }],

  ['POST', '/proyectos/:id/portada', async ({ env, params, request, usuario }) => {
    const p = await cargar(env, params.id);
    if (!acciones(usuario, p).includes('editar')) throw prohibido();
    const f = await request.formData();
    if (f.get('autorizacion') !== 'si') throw invalido('Confirma que tienes autorización de las personas que aparecen en la foto.');
    // Una foto nueva en un proyecto ya publicado también pasa por revisión si quien la sube no es revisor
    const aRevision = p.estado === 'publicado' && !puede(usuario, 'proyectos.revisar');
    const id = await guardarArchivo(env, f.get('archivo'), { privado: aRevision || p.estado !== 'publicado', usuarioId: usuario.id, soloImagen: true });
    const anterior = p.portada_archivo_id;
    await env.DB.prepare(`UPDATE proyectos SET portada_archivo_id = ?, estado = ?, actualizado_en = datetime('now') WHERE id = ?`).bind(id, aRevision ? 'en_revision' : p.estado, p.id).run();
    if (aRevision) await visibilidad(env, p, false);
    if (anterior) await borrarArchivo(env, anterior);
    await registrar(env.DB, 'proyecto', p.id, 'portada actualizada', usuario.id);
    return { ok: true, estado: aRevision ? 'en_revision' : p.estado, portada: `/api/archivos/${id}` };
  }, { sesion: true }],

  ['POST', '/ia/redactar', async ({ env, request, usuario }) => {
    await limitar(env, 'ia', usuario.id, 40, 60);
    const b = await leerJson(request);
    const notas = requerido(b.notas, 'notas', 3000);
    try {
      return await redactarProyecto(env, { titulo: texto(b.titulo, 150), notas, territorio: texto(b.territorio, 150), beneficiarios: texto(b.beneficiarios, 200) });
    } catch (e) {
      console.error('redactar', e);
      return { modo: 'error', aviso: 'La IA no respondió. Intenta de nuevo o escribe el texto a mano.' };
    }
  }, { sesion: true }],
];
