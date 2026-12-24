// Guarda archivos en R2 (binding ARCHIVOS) si está configurado; si no, en la tabla `archivos` de D1.
import { invalido } from './util.js';

const TIPOS_PERMITIDOS = {
  'image/jpeg': 'foto',
  'image/png': 'foto',
  'image/webp': 'foto',
  'application/pdf': 'documento',
  'application/xml': 'documento',
  'text/xml': 'documento',
};

// El tipo que dice el navegador se puede falsificar: se comprueba el contenido real del archivo
function contenidoReal(buf) {
  const b = new Uint8Array(buf.slice(0, 256));
  const t = String.fromCharCode(...b);
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return ['image/jpeg'];
  if (t.startsWith('\x89PNG\r\n\x1a\n')) return ['image/png'];
  if (t.startsWith('RIFF') && t.slice(8, 12) === 'WEBP') return ['image/webp'];
  if (t.startsWith('%PDF-')) return ['application/pdf'];
  if (/^(\xef\xbb\xbf)?\s*<\?xml/.test(t)) return ['application/xml', 'text/xml'];
  return [];
}

const MAX_D1 = 1_800_000; // una fila de D1 admite hasta 2 MB
const MAX_R2 = 10_000_000;

export function usaR2(env) {
  return Boolean(env.ARCHIVOS);
}

export async function guardarArchivo(env, archivo, { privado = true, usuarioId = null, soloImagen = false } = {}) {
  if (!archivo || typeof archivo.arrayBuffer !== 'function') throw invalido('No se recibió ningún archivo.');
  const mime = (archivo.type || '').toLowerCase();
  const clase = TIPOS_PERMITIDOS[mime];
  if (!clase) throw invalido('Tipo de archivo no permitido. Usa JPG, PNG, WEBP, PDF o XML.');
  if (soloImagen && clase !== 'foto') throw invalido('Aquí solo se aceptan fotos (JPG, PNG o WEBP).');

  const datos = await archivo.arrayBuffer();
  const max = usaR2(env) ? MAX_R2 : MAX_D1;
  if (datos.byteLength > max) {
    throw invalido(`El archivo pesa ${(datos.byteLength / 1e6).toFixed(1)} MB; el máximo es ${(max / 1e6).toFixed(1)} MB.`);
  }
  if (!contenidoReal(datos).includes(mime)) throw invalido('El archivo está dañado o su contenido no corresponde a su tipo.');
  const nombre = (archivo.name || 'archivo').slice(0, 200);

  if (usaR2(env)) {
    const clave = `${privado ? 'privado' : 'publico'}/${new Date().toISOString().slice(0, 7)}/${crypto.randomUUID()}-${nombre.replace(/[^\w.\-]/g, '_')}`;
    await env.ARCHIVOS.put(clave, datos, { httpMetadata: { contentType: mime } });
    const r = await env.DB.prepare(
      'INSERT INTO archivos (nombre, mime, tamano, almacen, clave_r2, privado, subido_por) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).bind(nombre, mime, datos.byteLength, 'r2', clave, privado ? 1 : 0, usuarioId).run();
    return r.meta.last_row_id;
  }

  const r = await env.DB.prepare(
    'INSERT INTO archivos (nombre, mime, tamano, almacen, datos, privado, subido_por) VALUES (?, ?, ?, ?, ?, ?, ?)'
  ).bind(nombre, mime, datos.byteLength, 'd1', datos, privado ? 1 : 0, usuarioId).run();
  return r.meta.last_row_id;
}

export async function leerArchivo(env, id) {
  const a = await env.DB.prepare('SELECT * FROM archivos WHERE id = ?').bind(id).first();
  if (!a) return null;
  if (a.almacen === 'estatico') return { meta: a, ruta: a.clave_r2 }; // datos de ejemplo en /public/demo
  let cuerpo;
  if (a.almacen === 'r2') {
    if (!env.ARCHIVOS) return null;
    const obj = await env.ARCHIVOS.get(a.clave_r2);
    if (!obj) return null;
    cuerpo = obj.body;
  } else {
    cuerpo = a.datos instanceof ArrayBuffer ? a.datos : new Uint8Array(a.datos);
  }
  return { meta: a, cuerpo };
}

export async function borrarArchivo(env, id) {
  const a = await env.DB.prepare('SELECT almacen, clave_r2 FROM archivos WHERE id = ?').bind(id).first();
  if (!a) return;
  if (a.almacen === 'r2' && env.ARCHIVOS) await env.ARCHIVOS.delete(a.clave_r2);
  // los archivos 'estatico' (ejemplos) viven en el repositorio: solo se borra el registro
  await env.DB.prepare('DELETE FROM archivos WHERE id = ?').bind(id).run();
}
