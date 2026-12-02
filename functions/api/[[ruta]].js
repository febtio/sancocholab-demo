// Punto de entrada de la API: /api/*
import { crearRouter } from '../../lib/router.js';
import { usuarioDeSesion } from '../../lib/auth.js';
import { json } from '../../lib/util.js';
import { rutasAuth } from '../../lib/rutas/auth.js';
import { rutasPublico } from '../../lib/rutas/publico.js';
import { rutasOllas } from '../../lib/rutas/ollas.js';
import { rutasProyectos } from '../../lib/rutas/proyectos.js';
import { rutasAdmin } from '../../lib/rutas/admin.js';

const despachar = crearRouter([...rutasAuth, ...rutasPublico, ...rutasOllas, ...rutasProyectos, ...rutasAdmin]);

export async function onRequest({ request, env }) {
  if (!env.DB) return json({ error: 'La base de datos no está conectada (falta el binding DB).' }, 500);
  const url = new URL(request.url);

  // Protección básica CSRF: las escrituras deben venir del mismo sitio
  if (!['GET', 'HEAD', 'OPTIONS'].includes(request.method)) {
    const origen = request.headers.get('origin');
    if (origen && origen !== url.origin) return json({ error: 'Origen no permitido.' }, 403);
  }

  const usuario = await usuarioDeSesion(env.DB, request);
  const ruta = url.pathname.replace(/^\/api/, '') || '/';
  return despachar({ request, env, url, ruta, usuario });
}
