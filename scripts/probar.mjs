// Prueba de punta a punta de la API. Uso: BASE=http://127.0.0.1:8788 CLAVE=... node scripts/probar.mjs
const BASE = process.env.BASE || 'http://127.0.0.1:8788';
const CLAVE = process.env.CLAVE || 'OllaDemo2026';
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
r = await anon.llamar('/publico/contacto', { metodo: 'POST', datos: { nombre: 'Prueba', correo: 'p@x.co', tipo: 'voluntariado', mensaje: 'hola' } });
ok(r.estado === 200, 'formulario de contacto guarda mensaje');
r = await anon.llamar('/archivos/1');
ok(r.estado === 302, 'portada pública de ejemplo accesible (redirige al archivo estático)');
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
ok((await resp.llamar('/archivos/11')).estado === 302, 'responsable sí ve la factura de su olla');
ok((await miem.llamar('/archivos/11')).estado === 404, 'miembro NO ve facturas');

// --- Flujo completo de una olla
r = await resp.llamar('/ollas', { metodo: 'POST', datos: { nombre: 'Olla de prueba', fecha: '2027-03-01', lugar: 'Salón', platos_estimados: 40 } });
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
for (const [k, v] of Object.entries({ tipo: 'factura_electronica', proveedor: 'Tienda', nit: '900', numero: 'F1', fecha: '2027-02-28', valor: '60000', categoria: 'Alimentos' })) fd.append(k, v);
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

console.log(fallos ? `\n${fallos} prueba(s) fallaron` : '\nTodas las pruebas pasaron');
process.exit(fallos ? 1 : 0);
