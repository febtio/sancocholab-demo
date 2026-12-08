// Punto de entrada de la API: /api/*
import { crearRouter } from '../../lib/router.js';
import { usuarioDeSesion } from '../../lib/auth.js';
import { json } from '../../lib/util.js';
import { rutasAuth } from '../../lib/rutas/auth.js';
import { rutasPublico } from '../../lib/rutas/publico.js';
import { rutasOllas } from '../../lib/rutas/ollas.js';
import { rutasProyectos } from '../../lib/rutas/proyectos.js';
import { rutasAdmin } from '../../lib/rutas/admin.js';
import { rutasAgenda } from '../../lib/rutas/agenda.js';

const despachar = crearRouter([...rutasAuth, ...rutasPublico, ...rutasOllas, ...rutasProyectos, ...rutasAdmin, ...rutasAgenda]);

export async function onRequest({ request, env }) {
  if (!env.DB) return json({ error: 'La base de datos no está conectada (falta el binding DB).' }, 500);
  const url = new URL(request.url);

  // Protección CSRF: las escrituras deben venir del mismo sitio
  if (!['GET', 'HEAD', 'OPTIONS'].includes(request.method)) {
    const origen = request.headers.get('origin');
    const sitio = request.headers.get('sec-fetch-site');
    if ((origen && origen !== url.origin) || (sitio && !['same-origin', 'none'].includes(sitio))) {
      return seguro(json({ error: 'Origen no permitido.' }, 403));
    }
  }

  const usuario = await usuarioDeSesion(env.DB, request);
  const ruta = url.pathname.replace(/^\/api/, '') || '/';
  return seguro(await despachar({ request, env, url, ruta, usuario }));
}

// Cabeceras de seguridad para todas las respuestas de la API
const CABECERAS = {
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Content-Security-Policy': "default-src 'none'; img-src 'self'; media-src 'self'; frame-ancestors 'none'; sandbox",
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Cross-Origin-Resource-Policy': 'same-origin',
};
function seguro(res) {
  const r = new Response(res.body, res); // copia con cabeceras editables
  for (const [k, v] of Object.entries(CABECERAS)) r.headers.set(k, v);
  if ((r.headers.get('content-type') || '').includes('json') && !r.headers.has('cache-control')) r.headers.set('Cache-Control', 'no-store');
  return r;
}
