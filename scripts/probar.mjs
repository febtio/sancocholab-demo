// Prueba de punta a punta de la API. Uso: BASE=http://127.0.0.1:8788 CLAVE=... node scripts/probar.mjs
const BASE = process.env.BASE || 'http://127.0.0.1:8788';
import { readFileSync } from 'node:fs';
let CLAVE = process.env.CLAVE;
try { CLAVE ||= readFileSync(new URL('../.clave-demo', import.meta.url), 'utf8').trim(); } catch {}
if (!CLAVE) { console.log('✗ falta la contraseña de prueba: variable CLAVE o archivo .clave-demo'); process.exit(1); }
let fallos = 0;
const ok = (cond, msg) => { console.log(`${cond ? '✓' : '✗'} ${msg}`); if (!cond) fallos++; };

function cliente() {
  let cookie = '';
  const llamar = async (ruta, { metodo = 'GET', datos, form } = {}) => {
    const h = { origin: BASE };
    if (cookie) h.cookie = cookie;
    let body;
    if (form) body = form; else if (datos !== undefined) { body = JSON.stringify(datos); h['content-type'] = 'application/json'; }
    const r = await fetch(BASE + '/api' + ruta, { method: metodo, headers: h, body, redirect: 'manual' });
    const sc = r.headers.get('set-cookie');
    if (sc) cookie = sc.split(';')[0];
    const t = r.headers.get('content-type') || '';
    return { estado: r.status, cuerpo: t.includes('json') ? await r.json() : await r.text(), r };
  };
  return { llamar, entrar: (rol) => llamar('/auth/entrar', { metodo: 'POST', datos: { correo: `${rol}@demo.sancocholab.org`, clave: CLAVE } }) };
}

// PNG 1x1 válido
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
const archivoPng = (n = 'f.png') => new File([PNG], n, { type: 'image/png' });

const anon = cliente(), admin = cliente(), coord = cliente(), teso = cliente(), resp = cliente(), miem = cliente();

// --- Público
let r = await anon.llamar('/publico/inicio');
ok(r.estado === 200 && r.cuerpo.programas.length === 4, 'inicio público responde con 4 programas');
ok(r.cuerpo.cifras.platos_servidos > 0, `cifras de impacto: ${r.cuerpo.cifras.platos_servidos} platos`);
r = await anon.llamar('/publico/proyectos?tema=Juventudes');
ok(r.cuerpo.proyectos.length === 10, '10 proyectos juveniles publicados');
r = await anon.llamar('/publico/impacto');
ok(r.cuerpo.ollas.find((o) => o.estado === 'cerrada')?.invertido > 0 && r.cuerpo.ollas.find((o) => o.estado === 'en_revision')?.invertido === null, 'impacto: solo publica gasto de ollas cerradas');
r = await anon.llamar('/publico/asistente', { metodo: 'POST', datos: { pregunta: '¿Cómo me inscribo como voluntario?' } });
ok(r.estado === 200 && /volunt/i.test(r.cuerpo.respuesta), 'asistente responde sobre voluntariado');
r = await anon.llamar('/publico/contacto', { metodo: 'POST', datos: { nombre: 'Prueba', correo: 'p@x.co', tipo: 'voluntariado', mensaje: 'hola', acepta: 'si' } });
ok(r.estado === 200, 'formulario de contacto guarda mensaje');
r = await anon.llamar('/archivos/1');
ok(r.estado === 200 && /^image/.test(r.r.headers.get('content-type')), 'portada pública de ejemplo se entrega como imagen');
r = await anon.llamar('/archivos/11');
ok(r.estado === 404, 'factura privada NO accesible sin sesión');
r = await anon.llamar('/ollas');
ok(r.estado === 401, 'ollas requieren sesión');

// --- Sesiones
for (const [c, rol] of [[admin, 'admin'], [coord, 'coordinacion'], [teso, 'tesoreria'], [resp, 'responsable'], [miem, 'miembro']]) {
  r = await c.entrar(rol);
  ok(r.estado === 200 && r.cuerpo.usuario.rol === rol, `entra ${rol}`);
}
r = await anon.llamar('/auth/entrar', { metodo: 'POST', datos: { correo: 'admin@demo.sancocholab.org', clave: 'mala' } });
ok(r.estado === 401, 'contraseña incorrecta rechazada');

// --- Permisos por rol
ok((await miem.llamar('/ollas', { metodo: 'POST', datos: { nombre: 'x', fecha: '2027-01-01', lugar: 'x' } })).estado === 403, 'miembro NO puede crear ollas');
ok((await resp.llamar('/usuarios')).estado === 403, 'responsable NO gestiona usuarios');
ok((await teso.llamar('/mensajes')).estado === 403, 'tesorería NO ve mensajes');
ok((await coord.llamar('/mensajes')).estado === 200, 'coordinación ve mensajes');
ok((await miem.llamar('/reportes/gastos')).estado === 403, 'miembro NO ve reportes');
r = await resp.llamar('/ollas');
ok(r.cuerpo.ollas.every((o) => o.responsable_id === 4), 'responsable solo ve sus ollas');
ok((await miem.llamar('/ollas/1')).estado === 403, 'miembro NO ve detalle de una olla ajena');
ok((await resp.llamar('/archivos/11')).estado === 200, 'responsable sí ve la factura de su olla');
ok((await miem.llamar('/archivos/11')).estado === 404, 'miembro NO ve facturas');

// --- Flujo completo de una olla
r = await resp.llamar('/ollas', { metodo: 'POST', datos: { nombre: '[DEMO] Olla de prueba', fecha: '2026-11-15', lugar: 'Salón', platos_estimados: 40 } });
ok(r.estado === 201, 'responsable crea olla');
const oid = r.cuerpo.id;
r = await resp.llamar(`/ollas/${oid}/accion`, { metodo: 'POST', datos: { accion: 'enviar_presupuesto' } });
ok(r.estado === 400, 'no deja enviar presupuesto vacío');
r = await resp.llamar(`/ollas/${oid}/presupuesto`, { metodo: 'PUT', datos: { items: [{ concepto: 'Papa', categoria: 'Alimentos', cantidad: 2, valor_unitario: 30000 }, { concepto: 'Gas', categoria: 'Gas y combustible', cantidad: 1, valor_unitario: 85000 }] } });
ok(r.estado === 200 && r.cuerpo.total.presupuesto === 145000, 'presupuesto guardado: $145.000');
ok((await resp.llamar(`/ollas/${oid}/accion`, { metodo: 'POST', datos: { accion: 'enviar_presupuesto' } })).estado === 200, 'presupuesto enviado');
ok((await resp.llamar(`/ollas/${oid}/accion`, { metodo: 'POST', datos: { accion: 'aprobar_presupuesto' } })).estado === 400, 'responsable NO puede aprobar su propio presupuesto');
ok((await coord.llamar(`/ollas/${oid}/accion`, { metodo: 'POST', datos: { accion: 'devolver_presupuesto' } })).estado === 400, 'devolver exige comentario');
ok((await coord.llamar(`/ollas/${oid}/accion`, { metodo: 'POST', datos: { accion: 'aprobar_presupuesto', comentario: 'ok' } })).estado === 200, 'coordinación aprueba presupuesto');
let fd = new FormData();
for (const [k, v] of Object.entries({ tipo: 'factura_electronica', proveedor: 'Tienda', nit: '900', numero: 'F1', fecha: '2026-11-14', valor: '60000', categoria: 'Alimentos' })) fd.append(k, v);
fd.append('archivo', archivoPng('factura.png'));
r = await resp.llamar(`/ollas/${oid}/facturas`, { metodo: 'POST', form: fd });
ok(r.estado === 201, 'responsable sube factura con foto');
const fid = r.cuerpo.id;
fd = new FormData(); fd.append('proveedor', 'X'); fd.append('valor', '10'); fd.append('archivo', new File(['<script>'], 'a.html', { type: 'text/html' }));
ok((await resp.llamar(`/ollas/${oid}/facturas`, { metodo: 'POST', form: fd })).estado === 400, 'rechaza tipos de archivo no permitidos');
ok((await teso.llamar(`/facturas/${fid}/revision`, { metodo: 'PUT', datos: { decision: 'aprobada' } })).estado === 400, 'no se revisan facturas antes de realizar la olla');
ok((await resp.llamar(`/ollas/${oid}/accion`, { metodo: 'POST', datos: { accion: 'marcar_realizada', platos_servidos: 42, voluntarios: 8 } })).estado === 200, 'olla marcada como realizada');
ok((await resp.llamar(`/ollas/${oid}/accion`, { metodo: 'POST', datos: { accion: 'enviar_a_revision' } })).estado === 200, 'gastos enviados a tesorería');
ok((await coord.llamar(`/facturas/${fid}/revision`, { metodo: 'PUT', datos: { decision: 'aprobada' } })).estado === 403, 'coordinación NO aprueba facturas (solo tesorería)');
ok((await teso.llamar(`/facturas/${fid}/revision`, { metodo: 'PUT', datos: { decision: 'rechazada' } })).estado === 400, 'rechazar factura exige comentario');
ok((await teso.llamar(`/facturas/${fid}/revision`, { metodo: 'PUT', datos: { decision: 'aprobada' } })).estado === 200, 'tesorería aprueba factura');
r = await teso.llamar(`/ollas/${oid}`);
ok(r.cuerpo.acciones.includes('cerrar') && r.cuerpo.totales.gastado_aprobado === 60000, 'olla lista para cerrar; gastado $60.000');
ok((await teso.llamar(`/ollas/${oid}/accion`, { metodo: 'POST', datos: { accion: 'cerrar' } })).estado === 200, 'tesorería cierra la olla');
r = await resp.llamar(`/ollas/${oid}`);
ok(r.cuerpo.olla.estado === 'cerrada' && r.cuerpo.historial.length >= 7, `historial completo (${r.cuerpo.historial.length} eventos)`);
ok((await resp.llamar(`/facturas/${fid}`, { metodo: 'DELETE' })).estado === 400, 'no se borra factura aprobada');

// --- Fotos de olla y proyecto
fd = new FormData(); for (const [k, v] of Object.entries({ entidad: 'olla', entidad_id: String(oid), tipo: 'foto' })) fd.append(k, v); fd.append('archivo', archivoPng());
ok((await resp.llamar('/medios', { metodo: 'POST', form: fd })).estado === 400, 'foto sin autorización de imagen rechazada');
fd = new FormData(); for (const [k, v] of Object.entries({ entidad: 'olla', entidad_id: String(oid), tipo: 'foto', autorizacion: 'si' })) fd.append(k, v); fd.append('archivo', archivoPng());
r = await resp.llamar('/medios', { metodo: 'POST', form: fd });
ok(r.estado === 201 && r.cuerpo.estado === 'pendiente', 'foto del responsable queda pendiente');
const mid = r.cuerpo.id;
ok((await resp.llamar(`/medios/${mid}/revision`, { metodo: 'PUT', datos: { decision: 'aprobado' } })).estado === 403, 'responsable NO aprueba fotos');
ok((await coord.llamar(`/medios/${mid}/revision`, { metodo: 'PUT', datos: { decision: 'aprobado' } })).estado === 200, 'coordinación aprueba la foto');
fd = new FormData(); for (const [k, v] of Object.entries({ entidad: 'olla', entidad_id: String(oid), tipo: 'video', url_video: 'https://youtu.be/dQw4w9WgXcQ' })) fd.append(k, v);
ok((await resp.llamar('/medios', { metodo: 'POST', form: fd })).estado === 201, 'video de YouTube agregado por enlace');

// --- Proyectos
r = await miem.llamar('/proyectos', { metodo: 'POST', datos: { titulo: 'Proyecto prueba', tema: 'Huerta' } });
ok(r.estado === 201, 'miembro crea proyecto');
const pid = r.cuerpo.id;
r = await miem.llamar('/ia/redactar', { metodo: 'POST', datos: { notas: 'sembramos con los vecinos', titulo: 'Proyecto prueba' } });
ok(r.estado === 200 && r.cuerpo.descripcion, `IA redacta (modo ${r.cuerpo.modo})`);
ok((await miem.llamar(`/proyectos/${pid}`, { metodo: 'PUT', datos: { titulo: 'Proyecto prueba', tema: 'Huerta', resumen: 'Resumen', descripcion: 'Desc' } })).estado === 200, 'miembro edita su proyecto');
ok((await resp.llamar(`/proyectos/${pid}`)).estado === 403, 'otro miembro NO puede ver/editar el proyecto ajeno');
ok((await miem.llamar(`/proyectos/${pid}/accion`, { metodo: 'POST', datos: { accion: 'publicar' } })).estado === 400, 'miembro NO puede publicar directo');
ok((await miem.llamar(`/proyectos/${pid}/accion`, { metodo: 'POST', datos: { accion: 'enviar' } })).estado === 200, 'miembro envía a revisión');
ok((await coord.llamar(`/proyectos/${pid}/accion`, { metodo: 'POST', datos: { accion: 'publicar' } })).estado === 200, 'coordinación publica');
r = await anon.llamar(`/publico/proyectos/${pid}`);
ok(r.estado === 200, 'proyecto visible en el sitio público');
// foto nueva de un miembro en un proyecto publicado: no se publica sin revisión
fd = new FormData(); fd.append('autorizacion', 'si'); fd.append('archivo', archivoPng());
r = await miem.llamar(`/proyectos/${pid}/portada`, { metodo: 'POST', form: fd });
ok(r.estado === 200 && r.cuerpo.estado === 'en_revision', 'portada nueva en proyecto publicado vuelve a revisión');
ok((await anon.llamar(r.cuerpo.portada.replace('/api', ''))).estado === 404, 'la portada sin revisar NO se ve en público');
ok((await coord.llamar(`/proyectos/${pid}/accion`, { metodo: 'POST', datos: { accion: 'publicar' } })).estado === 200, 'coordinación vuelve a publicar');
ok((await anon.llamar(r.cuerpo.portada.replace('/api', ''))).estado === 200, 'al publicar, la portada se abre al público');
ok((await miem.llamar(`/proyectos/${pid}`, { metodo: 'PUT', datos: { titulo: 'Proyecto prueba 2', tema: 'Huerta', resumen: 'Resumen' } })).cuerpo.estado === 'en_revision', 'si el autor edita algo publicado, vuelve a revisión');

// --- Usuarios
r = await admin.llamar('/usuarios', { metodo: 'POST', datos: { nombre: 'Nueva', correo: `nueva-${Date.now()}@demo.sancocholab.org`, rol: 'miembro', clave: 'ClaveSegura1' } });
ok(r.estado === 201, 'admin crea usuario');
ok((await admin.llamar(`/usuarios/1`, { metodo: 'PUT', datos: { rol: 'miembro' } })).estado === 400, 'admin no puede quitarse su propio rol');
r = await admin.llamar('/reportes/gastos?formato=csv');
ok(r.estado === 200 && String(r.cuerpo).includes('proveedor'), 'reporte CSV para el contador');
r = await coord.llamar('/tablero');
ok(Array.isArray(r.cuerpo.pendientes), `tablero coordinación: ${r.cuerpo.pendientes.map((p) => p.n + ' ' + p.texto).join(' | ')}`);
ok((await coord.llamar('/ollas', { metodo: 'POST', datos: {} , })).estado === 400, 'validación: crear olla sin datos falla con 400');
r = await fetch(BASE + '/api/auth/salir', { method: 'POST', headers: { origin: 'https://otro-sitio.com' } });
ok(r.status === 403, 'protección CSRF: rechaza escrituras desde otro origen');

// --- Seguridad
r = await anon.llamar('/publico/contacto', { metodo: 'POST', datos: { nombre: 'Prueba', correo: 'p@x.co', tipo: 'otro', mensaje: 'hola' } });
ok(r.estado === 400, 'contacto sin autorización de datos: rechazado');
fd = new FormData(); for (const [k, v] of Object.entries({ entidad: 'proyecto', entidad_id: String(pid), tipo: 'foto', autorizacion: 'si' })) fd.append(k, v);
fd.append('archivo', new File(['<script>alert(1)</script>'], 'f.png', { type: 'image/png' }));
ok((await miem.llamar('/medios', { metodo: 'POST', form: fd })).estado === 400, 'archivo disfrazado de imagen: rechazado');
r = await anon.llamar('/archivos/%E0%A4%A');
ok(r.estado === 400, 'dirección mal formada responde 400, no error del servidor');
ok((await admin.llamar('/usuarios', { metodo: 'POST', datos: { nombre: 'Z', correo: `z-${Date.now()}@demo.sancocholab.org`, rol: 'miembro', clave: '1234567890' } })).estado === 400, 'contraseña obvia: rechazada');
r = await fetch(BASE + '/api/auth/yo', { headers: { 'content-type': 'application/json' } });
ok(r.headers.get('x-frame-options') === 'DENY' && r.headers.get('cache-control') === 'no-store', 'la API lleva cabeceras de seguridad y no guarda datos de sesión');
r = await fetch(BASE + '/api/auth/entrar', { method: 'POST', headers: { origin: 'https://otro.example', 'content-type': 'application/json' }, body: '{}' });
ok(r.status === 403, 'escritura desde otro sitio: rechazada');
r = await resp.llamar('/ollas', { metodo: 'POST', datos: { nombre: 'Olla futura', fecha: '2099-01-01', lugar: 'x', platos_estimados: 1 } });
const of = r.cuerpo.id;
await resp.llamar(`/ollas/${of}/presupuesto`, { metodo: 'PUT', datos: { items: [{ concepto: 'Papa', categoria: 'Alimentos', cantidad: 1, valor_unitario: 1000 }] } });
await resp.llamar(`/ollas/${of}/accion`, { metodo: 'POST', datos: { accion: 'enviar_presupuesto' } });
await coord.llamar(`/ollas/${of}/accion`, { metodo: 'POST', datos: { accion: 'aprobar_presupuesto' } });
ok((await resp.llamar(`/ollas/${of}/accion`, { metodo: 'POST', datos: { accion: 'marcar_realizada', platos_servidos: 1 } })).estado === 400, 'una olla con fecha futura no se puede marcar como realizada');
r = await coord.llamar('/mensajes');
const mens = r.cuerpo.mensajes.find((m) => m.correo === 'p@x.co');
ok((await teso.llamar(`/mensajes/${mens.id}`, { metodo: 'DELETE' })).estado === 403 && (await coord.llamar(`/mensajes/${mens.id}`, { metodo: 'DELETE' })).estado === 200, 'solo coordinación o administración borra mensajes');
// cambio de contraseña cierra las demás sesiones
const uc = `clave-${Date.now()}@demo.sancocholab.org`;
await admin.llamar('/usuarios', { metodo: 'POST', datos: { nombre: 'Clave', correo: uc, rol: 'miembro', clave: 'Arepa-Huevo-77' } });
const s1 = cliente(), s2 = cliente();
for (const s of [s1, s2]) await s.llamar('/auth/entrar', { metodo: 'POST', datos: { correo: uc, clave: 'Arepa-Huevo-77' } });
ok((await s1.llamar('/auth/cambiar-clave', { metodo: 'POST', datos: { actual: 'Arepa-Huevo-77', nueva: 'Lulo-Panela-88' } })).estado === 200, 'cambia su contraseña');
ok((await s1.llamar('/auth/yo')).cuerpo.usuario && !(await s2.llamar('/auth/yo')).cuerpo.usuario, 'al cambiar la contraseña se cierran las otras sesiones');
// adivinar contraseñas se bloquea
let ult;
for (let i = 0; i < 7; i++) ult = await anon.llamar('/auth/entrar', { metodo: 'POST', datos: { correo: uc, clave: 'incorrecta' + i } });
ok(ult.estado === 429, 'tras 6 intentos fallidos, la entrada se bloquea por un rato');

console.log(fallos ? `\n${fallos} prueba(s) fallaron` : '\nTodas las pruebas pasaron');
process.exit(fallos ? 1 : 0);
