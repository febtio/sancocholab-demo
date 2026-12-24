import { ErrorApi, json, noAutorizado, prohibido } from './util.js';
import { puede } from './permisos.js';

function decodificar(v) {
  try { return decodeURIComponent(v); } catch { throw new ErrorApi(400, 'Dirección no válida.'); }
}

// Rutas: [metodo, '/ruta/:param', manejador, { sesion: bool, capacidad: string }]
export function crearRouter(rutas) {
  const compiladas = rutas.map(([metodo, patron, manejador, opciones = {}]) => {
    const nombres = [];
    const re = new RegExp(
      '^' + patron.replace(/:([a-z_]+)/g, (_, n) => (nombres.push(n), '([^/]+)')) + '/?$'
    );
    return { metodo, re, nombres, manejador, opciones };
  });

  return async function despachar(ctx) {
    const { request, ruta } = ctx;
    let metodoNoPermitido = false;
    for (const r of compiladas) {
      const m = ruta.match(r.re);
      if (!m) continue;
      if (r.metodo !== request.method) {
        metodoNoPermitido = true;
        continue;
      }
      try {
        ctx.params = Object.fromEntries(r.nombres.map((n, i) => [n, decodificar(m[i + 1])]));
        if (r.opciones.sesion && !ctx.usuario) throw noAutorizado();
        if (r.opciones.capacidad && !puede(ctx.usuario, r.opciones.capacidad)) {
          throw ctx.usuario ? prohibido() : noAutorizado();
        }
        const res = await r.manejador(ctx);
        return res instanceof Response ? res : json(res ?? { ok: true });
      } catch (e) {
        if (e instanceof ErrorApi) return json({ error: e.message }, e.estado);
        console.error(e);
        return json({ error: 'Ocurrió un error inesperado. Intenta de nuevo.' }, 500);
      }
    }
    return json({ error: metodoNoPermitido ? 'Método no permitido.' : 'Ruta no encontrada.' }, metodoNoPermitido ? 405 : 404);
  };
}
