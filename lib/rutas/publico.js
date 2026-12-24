import { json, leerJson, requerido, texto, invalido, correoValido, noEncontrado } from '../util.js';
import { leerArchivo } from '../archivos.js';
import { responderAsistente, iaActiva } from '../ia.js';
import { puede } from '../permisos.js';
import { proximoEvento } from './agenda.js';
import { ipDe, limitar } from '../limites.js';

async function cifrasImpacto(db) {
  const r = await db.prepare(
    `SELECT
       (SELECT COUNT(*) FROM ollas WHERE estado IN ('realizada','en_revision','cerrada')) AS ollas_realizadas,
       (SELECT COALESCE(SUM(platos_servidos),0) FROM ollas WHERE estado IN ('realizada','en_revision','cerrada')) AS platos_servidos,
       (SELECT COALESCE(SUM(voluntarios),0) FROM ollas WHERE estado IN ('realizada','en_revision','cerrada')) AS manos_voluntarias,
       (SELECT COUNT(*) FROM proyectos WHERE estado = 'publicado') AS proyectos_publicados,
       (SELECT COALESCE(SUM(f.valor),0) FROM facturas f JOIN ollas o ON o.id = f.olla_id WHERE o.estado = 'cerrada' AND f.estado = 'aprobada') AS invertido_cerradas,
       (SELECT COALESCE(SUM(platos_servidos),0) FROM ollas WHERE estado = 'cerrada') AS platos_cerradas`
  ).first();
  r.costo_por_plato = r.platos_cerradas ? Math.round(r.invertido_cerradas / r.platos_cerradas) : null;
  return r;
}

const portadaUrl = (id) => (id ? `/api/archivos/${id}` : null);

export const rutasPublico = [
  ['GET', '/publico/inicio', async ({ env }) => {
    const [programas, proyectos, cifras, proximo] = await Promise.all([
      env.DB.prepare('SELECT id, nombre, descripcion, meta FROM programas WHERE activo = 1 ORDER BY orden').all(),
      env.DB.prepare(
        `SELECT id, titulo, tema, anio, resumen, portada_archivo_id FROM proyectos WHERE estado = 'publicado' ORDER BY actualizado_en DESC LIMIT 8`
      ).all(),
      cifrasImpacto(env.DB),
      proximoEvento(env.DB),
    ]);
    return {
      proximo,
      programas: programas.results,
      proyectos: proyectos.results.map((p) => ({ ...p, portada: portadaUrl(p.portada_archivo_id) })),
      cifras,
    };
  }],

  ['GET', '/publico/programas', async ({ env }) => {
    const r = await env.DB.prepare('SELECT * FROM programas WHERE activo = 1 ORDER BY orden').all();
    return { programas: r.results };
  }],

  ['GET', '/publico/proyectos', async ({ env, url }) => {
    const tema = url.searchParams.get('tema');
    const q = (url.searchParams.get('q') || '').trim();
    let sql = `SELECT id, titulo, tema, anio, resumen, territorio, portada_archivo_id FROM proyectos WHERE estado = 'publicado'`;
    const args = [];
    if (tema) { sql += ' AND tema = ?'; args.push(tema); }
    if (q) { sql += ' AND (titulo LIKE ? OR resumen LIKE ? OR territorio LIKE ?)'; const l = `%${q.slice(0, 40)}%`; args.push(l, l, l); }
    sql += ' ORDER BY anio DESC, titulo';
    const r = await env.DB.prepare(sql).bind(...args).all();
    const temas = await env.DB.prepare(`SELECT DISTINCT tema FROM proyectos WHERE estado = 'publicado' ORDER BY tema`).all();
    return {
      proyectos: r.results.map((p) => ({ ...p, portada: portadaUrl(p.portada_archivo_id) })),
      temas: temas.results.map((t) => t.tema),
    };
  }],

  ['GET', '/publico/proyectos/:id', async ({ env, params }) => {
    const p = await env.DB.prepare(
      `SELECT p.id, p.titulo, p.resumen, p.descripcion, p.territorio, p.beneficiarios, p.tema, p.anio, p.enlace_externo, p.portada_archivo_id, u.nombre AS autor
       FROM proyectos p LEFT JOIN usuarios u ON u.id = p.autor_id WHERE p.id = ? AND p.estado = 'publicado'`
    ).bind(params.id).first();
    if (!p) throw noEncontrado('Proyecto');
    const medios = await env.DB.prepare(
      `SELECT id, tipo, archivo_id, url_video, descripcion FROM medios WHERE entidad = 'proyecto' AND entidad_id = ? AND estado = 'aprobado' ORDER BY id`
    ).bind(p.id).all();
    return {
      proyecto: { ...p, autor: p.autor ? p.autor.split(' ')[0] : null, portada: portadaUrl(p.portada_archivo_id) },
      medios: medios.results.map((m) => ({ ...m, url: m.archivo_id ? `/api/archivos/${m.archivo_id}` : null })),
    };
  }],

  ['GET', '/publico/impacto', async ({ env }) => {
    const cifras = await cifrasImpacto(env.DB);
    const ollas = await env.DB.prepare(
      `SELECT o.id, o.nombre, o.fecha, o.lugar, o.territorio, o.platos_servidos, o.voluntarios, o.estado,
        (SELECT COALESCE(SUM(valor),0) FROM facturas f WHERE f.olla_id = o.id AND f.estado = 'aprobada') AS invertido
       FROM ollas o WHERE o.estado IN ('realizada','en_revision','cerrada') ORDER BY o.fecha DESC LIMIT 24`
    ).all();
    const fotos = await env.DB.prepare(
      `SELECT m.entidad_id AS olla_id, m.archivo_id, m.descripcion FROM medios m
       WHERE m.entidad = 'olla' AND m.estado = 'aprobado' AND m.tipo = 'foto' ORDER BY m.id DESC LIMIT 60`
    ).all();
    const porOlla = {};
    for (const f of fotos.results) (porOlla[f.olla_id] ||= []).push({ url: `/api/archivos/${f.archivo_id}`, descripcion: f.descripcion });
    return {
      cifras,
      ollas: ollas.results.map((o) => ({
        ...o,
        invertido: o.estado === 'cerrada' ? o.invertido : null, // solo se publica el gasto de ollas cerradas (revisadas)
        fotos: porOlla[o.id] || [],
      })),
    };
  }],

  ['POST', '/publico/contacto', async ({ env, request }) => {
    const b = await leerJson(request);
    if (b.sitio_web) return { ok: true }; // campo trampa contra robots
    await limitar(env, 'contacto', ipDe(request), 20, 60); // amplio: en una jornada muchas personas comparten el mismo wifi
    const nombre = requerido(b.nombre, 'nombre', 120);
    const correo = requerido(b.correo, 'correo', 200).toLowerCase();
    if (!correoValido(correo)) throw invalido('El correo no parece válido.');
    const tipos = ['voluntariado', 'donacion', 'alianza', 'inscripcion', 'otro'];
    const tipo = tipos.includes(b.tipo) ? b.tipo : 'otro';
    const mensaje = requerido(b.mensaje, 'mensaje', 3000);
    if (b.acepta !== 'si' && b.acepta !== true) throw invalido('Para responderte necesitamos que autorices el uso de tus datos.');
    await env.DB.prepare(`INSERT INTO mensajes (nombre, correo, telefono, tipo, mensaje, autorizo_en) VALUES (?, ?, ?, ?, ?, datetime('now'))`)
      .bind(nombre, correo, texto(b.telefono, 40), tipo, mensaje).run();
    return { ok: true, mensaje: '¡Gracias! Recibimos tu mensaje y la coordinación te contactará pronto.' };
  }],

  ['POST', '/publico/asistente', async ({ env, request }) => {
    const { pregunta, idioma } = await leerJson(request);
    const p = requerido(pregunta, 'pregunta', 400);
    await limitar(env, 'asistente', ipDe(request), 30, 10);
    const en = idioma === 'en';
    const [programas, proyectos] = await Promise.all([
      env.DB.prepare('SELECT nombre, descripcion, meta FROM programas WHERE activo = 1 ORDER BY orden').all(),
      env.DB.prepare(`SELECT id, titulo, tema, resumen FROM proyectos WHERE estado = 'publicado'`).all(),
    ]);
    const contexto = [
      'SancochoLab es una comunidad/fundación en Colombia: "construir juntos, desde lo cotidiano y lo simbólico, formas más justas, afectivas y resilientes de habitar el mundo".',
      'Páginas: Inicio (/), Nosotros (/nosotros), Programas (/programas), Proyectos (/proyectos), Impacto (/impacto), Apóyanos: donar, ser aliado o voluntario (/apoyanos), Contacto (/contacto). Los miembros entran por /entrar.',
      'Para ser voluntario o inscribirse en un programa: llenar el formulario de /contacto eligiendo el tipo. Para donar o ser aliado: /apoyanos.',
      'PROGRAMAS: ' + programas.results.map((x) => `${x.nombre} (${x.meta || ''}): ${x.descripcion}`).join(' | '),
      'PROYECTOS PUBLICADOS: ' + proyectos.results.map((x) => `${x.titulo} [${x.tema}] /proyecto?id=${x.id}: ${x.resumen || ''}`).join(' | '),
    ].join('\n');

    try {
      const r = await responderAsistente(env, p, contexto + (en ? '\nIMPORTANTE: responde en inglés.' : ''));
      if (r) return { respuesta: r, modo: 'ia' };
    } catch (e) {
      console.error('asistente', e);
    }
    // Sin IA: respuestas por palabras clave
    const t = p.toLowerCase();
    const enlaces = [];
    const R = en ? {
      vol: ['To volunteer, write to us from the Contact form and choose "Volunteer". Our coordination team will get in touch.', 'Go to Contact'],
      don: ['You can support us with a donation or as a partner. See the options on Support us.', 'Go to Support us'],
      prog: ['These are the programs: ', 'See programs'],
      olla: ['Community kitchens are the heart of SancochoLab: we cook together to feed people and weave community. See them on Impact.', 'See impact'],
      proy: (n) => `There are ${n} published community projects.`, proyT: 'See projects',
      cont: ['Write to us from the Contact form.', 'Go to Contact'],
      otro: ["I don't have that answer yet. Write to us and our coordination team will reply.", 'Go to Contact'],
    } : {
      vol: ['Para ser voluntario, escríbenos desde el formulario de Contacto eligiendo "Voluntariado". La coordinación te contactará.', 'Ir a Contacto'],
      don: ['Puedes apoyar con una donación o como aliado. Mira las opciones en Apóyanos.', 'Ir a Apóyanos'],
      prog: ['Estos son los programas: ', 'Ver programas'],
      olla: ['Las ollas comunitarias son el corazón de SancochoLab: cocinamos juntos para alimentar y tejer comunidad. En Impacto ves las ollas realizadas.', 'Ver impacto'],
      proy: (n) => `Hay ${n} proyectos publicados de la comunidad.`, proyT: 'Ver proyectos',
      cont: ['Escríbenos desde el formulario de Contacto.', 'Ir a Contacto'],
      otro: ['No tengo esa respuesta todavía. Escríbenos y la coordinación te responde.', 'Ir a Contacto'],
    };
    let respuesta;
    if (/volunt/.test(t)) { respuesta = R.vol[0]; enlaces.push({ t: R.vol[1], u: '/contacto?tipo=voluntariado' }); }
    else if (/don|aport|plata|dinero|money|give|support/.test(t)) { respuesta = R.don[0]; enlaces.push({ t: R.don[1], u: '/apoyanos' }); }
    else if (/inscrib|program|taller|curso|formaci|sign|join|workshop|training|course/.test(t)) { respuesta = R.prog[0] + programas.results.map((x) => x.nombre).join(', ') + '.'; enlaces.push({ t: R.prog[1], u: '/programas' }); }
    else if (/olla|kitchen|food|meal|comida/.test(t)) { respuesta = R.olla[0]; enlaces.push({ t: R.olla[1], u: '/impacto' }); }
    else if (/proyect|project|joven|juvent|youth/.test(t)) { respuesta = R.proy(proyectos.results.length); enlaces.push({ t: R.proyT, u: '/proyectos' }); }
    else if (/contact|correo|whatsapp|tel|email|phone/.test(t)) { respuesta = R.cont[0]; enlaces.push({ t: R.cont[1], u: '/contacto' }); }
    else { respuesta = R.otro[0]; enlaces.push({ t: R.otro[1], u: '/contacto' }); }
    return { respuesta, enlaces, modo: iaActiva(env) ? 'respaldo' : 'demo' };
  }],

  // Archivos: los públicos se sirven a todos; los privados (facturas, fotos sin aprobar) solo a quien corresponde
  ['GET', '/archivos/:id', async ({ env, params, usuario, url }) => {
    const r = await leerArchivo(env, params.id);
    if (!r) throw noEncontrado('Archivo');
    const a = r.meta;
    if (a.privado) {
      if (!usuario) throw noEncontrado('Archivo');
      let permitido = a.subido_por === usuario.id || puede(usuario, 'ollas.ver_todas') || puede(usuario, 'proyectos.revisar');
      if (!permitido) {
        const f = await env.DB.prepare(
          `SELECT 1 FROM facturas f JOIN ollas o ON o.id = f.olla_id WHERE (f.archivo_id = ?1 OR f.xml_archivo_id = ?1) AND o.responsable_id = ?2
           UNION SELECT 1 FROM medios m JOIN ollas o ON m.entidad = 'olla' AND o.id = m.entidad_id WHERE m.archivo_id = ?1 AND o.responsable_id = ?2
           UNION SELECT 1 FROM medios m JOIN proyectos p ON m.entidad = 'proyecto' AND p.id = m.entidad_id WHERE m.archivo_id = ?1 AND p.autor_id = ?2
           UNION SELECT 1 FROM proyectos p WHERE p.portada_archivo_id = ?1 AND p.autor_id = ?2`
        ).bind(a.id, usuario.id).first();
        permitido = Boolean(f);
      }
      if (!permitido) throw noEncontrado('Archivo');
    }
    if (r.ruta) { // imágenes de ejemplo: se entregan directo, sin redirección
      const est = await env.ASSETS.fetch(new URL(r.ruta, url));
      return new Response(est.body, { status: est.status, headers: { 'content-type': a.mime, 'cache-control': a.privado ? 'private, no-store' : 'public, max-age=86400' } });
    }
    const enPantalla = /^image\/|pdf$/.test(a.mime); // los XML se descargan, no se abren en el navegador
    return new Response(r.cuerpo, {
      headers: {
        'content-type': a.mime,
        'content-disposition': `${enPantalla ? 'inline' : 'attachment'}; filename*=UTF-8''${encodeURIComponent(a.nombre)}`,
        'cache-control': a.privado ? 'private, no-store' : 'public, max-age=86400',
        'x-content-type-options': 'nosniff',
      },
    });
  }],
];
