"""Genera las páginas del área de miembros (/app). Uso: python3 scripts/paginas_panel.py"""
import os

RAIZ = os.path.join(os.path.dirname(__file__), "..", "public", "app")
os.makedirs(RAIZ, exist_ok=True)

PLANTILLA = """<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{titulo} — Área de miembros SancochoLab</title>
<meta name="robots" content="noindex">
<link rel="icon" href="/img/favicon.svg" type="image/svg+xml">
<link rel="manifest" href="/manifest.webmanifest">
<meta name="theme-color" content="#A70D3C">
<link rel="apple-touch-icon" href="/iconos/icono-180.png">
<meta name="apple-mobile-web-app-title" content="SancochoLab">
<link rel="stylesheet" href="/css/estilo.css">
</head>
<body>
<a class="saltar" href="#contenido">Saltar al contenido</a>
<div class="panel"><main class="contenido" id="contenido" tabindex="-1"><p role="status">Cargando…</p></main></div>
<script type="module">
import {{ api, esc, pesos, fecha, numero, mensaje, comprimirImagen, $, $$ }} from '/js/comun.js';
import {{ iniciarPanel, estado, dialogo, confirmar, ESTADOS_OLLA, ESTADOS_PROYECTO }} from '/js/panel.js';
import {{ pintarMedios }} from '/js/medios.js';
const ctx = await iniciarPanel();
const C = $('#contenido');
const qs = new URLSearchParams(location.search);
{js}
</script>
</body>
</html>
"""

P = {}

# ---------------------------------------------------------------- Tablero
P["index.html"] = ("Inicio", r"""
const t = await api('/tablero');
C.innerHTML = `
  <div><h1>Hola, ${esc(ctx.usuario.nombre.split(' ')[0])}</h1>
  <p class="nota">Tu rol: <b>${esc(ctx.rol.nombre)}</b> — ${esc(ctx.rol.descripcion)}</p></div>
  <section><h2 style="font-size:26px;margin-bottom:12px">Lo que necesita tu atención</h2>
    ${t.pendientes.length ? `<div class="pendientes">${t.pendientes.map((p) => `<a class="pendiente-item" href="${p.enlace}"><b>${p.n}</b>${esc(p.texto)}</a>`).join('')}</div>`
      : '<div class="vacio">Todo al día. No tienes nada pendiente.</div>'}
  </section>
  <div class="fila-acc">
    ${ctx.tiene('ollas.crear') ? '<a class="btn" href="/app/ollas?nueva=1">+ Nueva olla</a>' : ''}
    <a class="btn sec" href="/app/proyectos?nuevo=1">+ Nuevo proyecto</a>
  </div>
  <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:24px">
    ${t.mis_ollas.length ? `<section class="tarjeta"><h2 style="font-size:24px;margin-bottom:12px">Ollas recientes</h2>
      ${t.mis_ollas.map((o) => `<p class="fila-acc" style="justify-content:space-between;margin:8px 0"><a href="/app/olla?id=${o.id}">${esc(o.nombre)}</a>${estado(o.estado, ESTADOS_OLLA)}</p>`).join('')}
      <a href="/app/ollas">Ver todas →</a></section>` : ''}
    <section class="tarjeta"><h2 style="font-size:24px;margin-bottom:12px">Mis proyectos</h2>
      ${t.mis_proyectos.map((p) => `<p class="fila-acc" style="justify-content:space-between;margin:8px 0"><a href="/app/proyecto?id=${p.id}">${esc(p.titulo)}</a>${estado(p.estado, ESTADOS_PROYECTO)}</p>`).join('') || '<p class="nota">Aún no has creado proyectos.</p>'}
      <a href="/app/proyectos">Ver mis proyectos →</a></section>
  </div>`;
""")

# ---------------------------------------------------------------- Lista de ollas
P["ollas.html"] = ("Ollas comunitarias", r"""
async function cargar() {
  const filtro = qs.get('estado') || '';
  const d = await api('/ollas' + (filtro ? '?estado=' + filtro : ''));
  C.innerHTML = `
    <div class="fila-acc" style="justify-content:space-between"><h1>Ollas comunitarias</h1>
      ${d.puede_crear ? '<button class="btn" id="nueva">+ Nueva olla</button>' : ''}</div>
    <p class="nota" style="margin:0">Flujo: borrador → presupuesto aprobado por coordinación → olla realizada → facturas revisadas por tesorería → cerrada.</p>
    <label class="campo" style="max-width:320px">Filtrar por estado
      <select id="filtro"><option value="">Todas</option>${Object.entries(d.estados).map(([k, v]) => `<option value="${k}" ${k === filtro ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
    ${d.ollas.length ? `<div class="tarjeta tabla-caja"><table>
      <thead><tr><th>Olla</th><th>Fecha</th><th>Responsable</th><th>Estado</th><th class="num">Presupuesto</th><th class="num">Gastado (aprobado)</th><th class="num">Facturas por revisar</th></tr></thead>
      <tbody>${d.ollas.map((o) => `<tr>
        <td><a href="/app/olla?id=${o.id}"><b>${esc(o.nombre)}</b></a><br><span class="nota">${esc(o.lugar)}</span></td>
        <td>${fecha(o.fecha)}</td><td>${esc(o.responsable_nombre)}</td><td>${estado(o.estado, d.estados)}</td>
        <td class="num">${pesos(o.presupuesto)}</td><td class="num">${pesos(o.gastado_aprobado)}</td><td class="num">${o.facturas_pendientes || '—'}</td></tr>`).join('')}
      </tbody></table></div>` : '<div class="vacio">No hay ollas con este filtro.</div>'}`;
  $('#filtro').addEventListener('change', (e) => { location.search = e.target.value ? '?estado=' + e.target.value : ''; });
  $('#nueva')?.addEventListener('click', nuevaOlla);
}
async function nuevaOlla() {
  let responsables = '';
  if (ctx.usuario.rol === 'admin' || ctx.usuario.rol === 'coordinacion') {
    const r = await api('/usuarios/responsables');
    responsables = `<label class="campo">Responsable<select name="responsable_id">${r.usuarios.map((u) => `<option value="${u.id}" ${u.id === ctx.usuario.id ? 'selected' : ''}>${esc(u.nombre)}</option>`).join('')}</select></label>`;
  }
  const d = dialogo(`<h2>Nueva olla</h2>
    <form class="form" id="fn">
      <label class="campo">Nombre<input name="nombre" required maxlength="150" placeholder="Olla del barrio …"></label>
      <div class="dos"><label class="campo">Fecha<input name="fecha" type="date" required></label>
      <label class="campo">Platos estimados<input name="platos_estimados" type="number" min="0"></label></div>
      <label class="campo">Lugar<input name="lugar" required maxlength="200"></label>
      <label class="campo">Barrio / localidad<input name="territorio" maxlength="150"></label>
      ${responsables}
      <label class="campo">Descripción<textarea name="descripcion" maxlength="2000"></textarea></label>
      <div id="m"></div>
      <div class="fila-acc"><button class="btn">Crear y armar presupuesto</button><button type="button" class="btn sec" data-cerrar-dialogo>Cancelar</button></div>
    </form>`);
  d.querySelector('#fn').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const r = await api('/ollas', { metodo: 'POST', datos: Object.fromEntries(new FormData(e.target)) });
      location.href = '/app/olla?id=' + r.id;
    } catch (err) { mensaje(d.querySelector('#m'), err.message, 'error'); }
  });
}
await cargar();
if (qs.get('nueva')) nuevaOlla();
""")

# ---------------------------------------------------------------- Detalle de olla
P["olla.html"] = ("Olla", r"""
const id = qs.get('id');
const PASOS = ['borrador', 'presupuesto_enviado', 'presupuesto_aprobado', 'realizada', 'en_revision', 'cerrada'];
const TIPOS = { factura_electronica: 'Factura electrónica', factura_papel: 'Factura en papel', recibo: 'Recibo', cuenta_cobro: 'Cuenta de cobro', otro: 'Otro' };
const NOM_FACT = { pendiente: 'Por revisar', aprobada: 'Aprobada', rechazada: 'Rechazada' };

async function cargar() {
  let d;
  try { d = await api('/ollas/' + encodeURIComponent(id)); }
  catch (e) { C.innerHTML = `<h1>Olla</h1><div class="msj error">${esc(e.message)}</div><a href="/app/ollas">← Volver</a>`; return; }
  const o = d.olla, t = d.totales, A = new Set(d.acciones);
  document.title = o.nombre + ' — SancochoLab';
  const idx = PASOS.indexOf(o.estado);
  const gastoTotal = t.gastado_aprobado + t.gastado_pendiente;
  const pct = t.presupuesto ? Math.min(100, Math.round((gastoTotal / t.presupuesto) * 100)) : 0;
  const editPres = A.has('editar_presupuesto');

  C.innerHTML = `
    <a href="/app/ollas">← Ollas</a>
    <div class="fila-acc" style="justify-content:space-between"><h1>${esc(o.nombre)}</h1>${estado(o.estado, ESTADOS_OLLA)}</div>
    <p class="nota" style="margin:0">${fecha(o.fecha)} · ${esc(o.lugar)}${o.territorio ? ' · ' + esc(o.territorio) : ''} · Responsable: <b>${esc(o.responsable_nombre)}</b></p>
    ${o.estado === 'cancelada' ? '' : `<ol class="pasos">${PASOS.map((p, i) => `<li class="${i < idx ? 'hecho' : i === idx ? 'actual' : ''}">${ESTADOS_OLLA[p]}</li>`).join('')}</ol>`}
    ${o.comentario_revision ? `<div class="msj info"><b>Comentario de revisión:</b> ${esc(o.comentario_revision)}</div>` : ''}
    <div class="kpis">
      <div class="kpi"><small>Presupuesto</small><b>${pesos(t.presupuesto)}</b></div>
      <div class="kpi"><small>Gastado aprobado</small><b>${pesos(t.gastado_aprobado)}</b></div>
      <div class="kpi"><small>Facturas por revisar</small><b>${pesos(t.gastado_pendiente)}</b></div>
      <div class="kpi"><small>Diferencia vs. presupuesto</small><b style="color:${t.presupuesto - gastoTotal < 0 ? 'var(--rojo)' : 'inherit'}">${pesos(t.presupuesto - gastoTotal)}</b></div>
      <div class="kpi"><small>Platos ${o.platos_servidos !== null ? 'servidos' : 'estimados'}</small><b>${numero(o.platos_servidos ?? o.platos_estimados)}</b></div>
    </div>
    <div class="barra ${gastoTotal > t.presupuesto ? 'pasado' : ''}" title="${pct}% del presupuesto"><i style="width:${pct}%"></i></div>
    <div class="fila-acc" id="acciones"></div>
    <div id="msj"></div>

    <section class="tarjeta"><div class="fila-acc" style="justify-content:space-between"><h2 style="font-size:26px">Presupuesto</h2>
      ${editPres ? '<button class="btn sec peq" id="addItem">+ Agregar ítem</button>' : ''}</div>
      <div class="tabla-caja"><table id="tPres" ${editPres ? '' : 'class="compacta"'}><thead><tr><th>Concepto</th><th>Categoría</th><th class="num">Cantidad</th><th class="num">Valor unitario</th><th class="num">Subtotal</th>${editPres ? '<th><span class="sr">Acciones</span></th>' : ''}</tr></thead><tbody></tbody>
      <tfoot><tr><th colspan="4">Total</th><th class="num" id="totPres">${pesos(t.presupuesto)}</th>${editPres ? '<td></td>' : ''}</tr></tfoot></table></div>
      ${editPres ? '<div class="fila-acc" style="margin-top:12px"><button class="btn" id="guardarPres">Guardar presupuesto</button><span class="nota">Guarda antes de enviarlo a aprobación.</span></div>' : ''}
    </section>

    <section class="tarjeta"><div class="fila-acc" style="justify-content:space-between"><h2 style="font-size:26px">Facturas y soportes</h2>
      ${A.has('subir_factura') ? '<button class="btn" id="subirFac">+ Subir factura</button>' : ''}</div>
      ${d.facturas.length ? `<div class="tabla-caja"><table><thead><tr><th>Soporte</th><th>Proveedor</th><th>Fecha</th><th>Categoría</th><th class="num">Valor</th><th>Estado</th><th><span class="sr">Acciones</span></th></tr></thead><tbody>
      ${d.facturas.map((f) => `<tr>
        <td>${f.url ? `<a href="${esc(f.url)}" target="_blank" rel="noopener"><img class="miniatura" src="${esc(f.url)}" alt="Ver soporte" data-respaldo="Ver archivo"></a>` : '—'}
          ${f.xml_url ? `<br><a href="${esc(f.xml_url)}" target="_blank" rel="noopener">XML</a>` : ''}</td>
        <td><b>${esc(f.proveedor)}</b><br><span class="nota">${esc(TIPOS[f.tipo] || f.tipo)}${f.nit ? ' · NIT ' + esc(f.nit) : ''}${f.numero ? ' · N.º ' + esc(f.numero) : ''}</span>${f.concepto ? `<br><span class="nota">${esc(f.concepto)}</span>` : ''}</td>
        <td>${fecha(f.fecha)}</td><td>${esc(f.categoria)}</td><td class="num">${pesos(f.valor)}</td>
        <td>${estado(f.estado, NOM_FACT)}${f.comentario_revision ? `<br><span class="nota">${esc(f.comentario_revision)}</span>` : ''}${f.revisado_por_nombre ? `<br><span class="nota">por ${esc(f.revisado_por_nombre)}</span>` : ''}</td>
        <td><div class="fila-acc">
          ${A.has('revisar_facturas') && f.estado !== 'aprobada' ? `<button class="btn ok peq" data-aprobar="${f.id}">Aprobar</button>` : ''}
          ${A.has('revisar_facturas') && f.estado !== 'rechazada' ? `<button class="btn sec peq" data-rechazar="${f.id}">Rechazar</button>` : ''}
          ${A.has('subir_factura') && f.estado !== 'aprobada' ? `<button class="btn sec peq" data-borrar="${f.id}">Borrar</button>` : ''}
        </div></td></tr>`).join('')}
      </tbody></table></div>` : `<p class="nota">${['borrador', 'presupuesto_enviado'].includes(o.estado) ? 'Las facturas se suben cuando el presupuesto esté aprobado.' : 'Aún no hay facturas.'}</p>`}
    </section>

    <section class="tarjeta"><h2 style="font-size:26px;margin-bottom:12px">Fotos y videos</h2><div id="medios"></div></section>

    <section class="tarjeta"><h2 style="font-size:26px;margin-bottom:12px">Historial</h2>
      ${d.historial.map((h) => `<p style="margin:6px 0;font-size:14px"><span class="nota">${fecha(h.creado_en)}</span> — <b>${esc(h.usuario_nombre || 'Sistema')}</b>: ${esc(h.accion)}${h.comentario ? ` <i>“${esc(h.comentario)}”</i>` : ''}</p>`).join('') || '<p class="nota">Sin movimientos.</p>'}
    </section>`;

  // ---- Presupuesto
  let items = d.items.map((x) => ({ ...x }));
  const pintarItems = () => {
    $('#tPres tbody').innerHTML = items.map((x, i) => editPres ? `<tr>
      <td><input value="${esc(x.concepto)}" data-i="${i}" data-k="concepto" aria-label="Concepto"></td>
      <td><select data-i="${i}" data-k="categoria" aria-label="Categoría">${d.categorias.map((c) => `<option ${c === x.categoria ? 'selected' : ''}>${c}</option>`).join('')}</select></td>
      <td class="num"><input type="number" min="0" step="any" value="${x.cantidad}" data-i="${i}" data-k="cantidad" style="width:90px" aria-label="Cantidad"></td>
      <td class="num"><input type="number" min="0" value="${x.valor_unitario}" data-i="${i}" data-k="valor_unitario" style="width:130px" aria-label="Valor unitario"></td>
      <td class="num">${pesos(x.cantidad * x.valor_unitario)}</td>
      <td><button class="btn sec peq" data-quitar="${i}" aria-label="Quitar ítem">×</button></td></tr>`
      : `<tr><td>${esc(x.concepto)}</td><td>${esc(x.categoria)}</td><td class="num">${numero(x.cantidad)}</td><td class="num">${pesos(x.valor_unitario)}</td><td class="num">${pesos(x.cantidad * x.valor_unitario)}</td></tr>`).join('')
      || `<tr><td colspan="6" class="nota">Sin ítems todavía.</td></tr>`;
    $('#totPres').textContent = pesos(items.reduce((s, x) => s + x.cantidad * x.valor_unitario, 0));
  };
  pintarItems();
  if (editPres) {
    $('#tPres').addEventListener('change', (e) => {
      const el = e.target; if (el.dataset.i === undefined) return;
      const it = items[el.dataset.i]; const k = el.dataset.k;
      it[k] = ['cantidad', 'valor_unitario'].includes(k) ? Number(el.value) || 0 : el.value;
      pintarItems();
    });
    $('#tPres').addEventListener('click', (e) => { const b = e.target.closest('[data-quitar]'); if (b) { items.splice(+b.dataset.quitar, 1); pintarItems(); } });
    $('#addItem').addEventListener('click', () => { items.push({ concepto: '', categoria: 'Alimentos', cantidad: 1, valor_unitario: 0 }); pintarItems(); });
    $('#guardarPres').addEventListener('click', async () => {
      try { await api(`/ollas/${id}/presupuesto`, { metodo: 'PUT', datos: { items } }); mensaje($('#msj'), 'Presupuesto guardado.'); cargar(); }
      catch (e) { mensaje($('#msj'), e.message, 'error'); }
    });
  }

  // ---- Acciones del flujo
  const BOT = {
    editar: ['Editar datos', 'sec'], enviar_presupuesto: ['Enviar presupuesto a aprobación', ''], aprobar_presupuesto: ['Aprobar presupuesto', 'ok'],
    devolver_presupuesto: ['Devolver con comentarios', 'sec'], marcar_realizada: ['Marcar olla como realizada', ''], enviar_a_revision: ['Enviar gastos a tesorería', ''],
    cerrar: ['Cerrar olla', 'ok'], cancelar: ['Cancelar olla', 'sec'],
  };
  $('#acciones').innerHTML = d.acciones.filter((a) => BOT[a]).map((a) => `<button class="btn ${BOT[a][1]}" data-acc="${a}">${BOT[a][0]}</button>`).join('');
  if (o.estado === 'en_revision' && ctx.tiene('ollas.cerrar') && !A.has('cerrar'))
    $('#acciones').insertAdjacentHTML('beforeend', '<span class="nota">Para cerrar, todas las facturas deben estar revisadas y al menos una aprobada.</span>');
  $('#acciones').addEventListener('click', async (e) => {
    const a = e.target.closest('[data-acc]')?.dataset.acc; if (!a) return;
    if (a === 'editar') return editar(o);
    const hacer = async (extra = {}) => {
      try { await api(`/ollas/${id}/accion`, { metodo: 'POST', datos: { accion: a, ...extra } }); cargar(); }
      catch (err) { mensaje($('#msj'), err.message, 'error'); throw err; }
    };
    if (['devolver_presupuesto', 'cancelar', 'aprobar_presupuesto', 'cerrar'].includes(a)) {
      const obligatorio = a !== 'aprobar_presupuesto' && a !== 'cerrar';
      const dl = dialogo(`<h2>${BOT[a][0]}</h2><form class="form"><label class="campo">Comentario ${obligatorio ? '' : '(opcional)'}<textarea name="c" ${obligatorio ? 'required' : ''}></textarea></label>
        <div class="fila-acc"><button class="btn">Confirmar</button><button type="button" class="btn sec" data-cerrar-dialogo>Cancelar</button></div></form>`);
      dl.querySelector('form').addEventListener('submit', async (ev) => { ev.preventDefault(); await hacer({ comentario: ev.target.c.value }).catch(() => {}); dl.close(); });
    } else if (a === 'marcar_realizada') {
      const dl = dialogo(`<h2>¿Cómo salió la olla?</h2><form class="form"><div class="dos">
        <label class="campo">Platos servidos<input name="p" type="number" min="0" required></label>
        <label class="campo">Voluntarios que ayudaron<input name="v" type="number" min="0"></label></div>
        <p class="nota" style="margin:0">Después sube las facturas y las fotos, y envía los gastos a tesorería.</p>
        <div class="fila-acc"><button class="btn">Guardar</button><button type="button" class="btn sec" data-cerrar-dialogo>Cancelar</button></div></form>`);
      dl.querySelector('form').addEventListener('submit', async (ev) => { ev.preventDefault(); await hacer({ platos_servidos: ev.target.p.value, voluntarios: ev.target.v.value }).catch(() => {}); dl.close(); });
    } else {
      e.target.disabled = true; await hacer().catch(() => { e.target.disabled = false; });
    }
  });

  // ---- Facturas: revisar, borrar, subir
  $$('[data-aprobar]').forEach((b) => b.addEventListener('click', async () => {
    try { await api(`/facturas/${b.dataset.aprobar}/revision`, { metodo: 'PUT', datos: { decision: 'aprobada' } }); cargar(); } catch (e) { mensaje($('#msj'), e.message, 'error'); }
  }));
  $$('[data-rechazar]').forEach((b) => b.addEventListener('click', () => {
    const dl = dialogo(`<h2>Rechazar factura</h2><form class="form"><label class="campo">¿Por qué? (el responsable lo verá)<textarea name="c" required></textarea></label>
      <div class="fila-acc"><button class="btn">Rechazar</button><button type="button" class="btn sec" data-cerrar-dialogo>Cancelar</button></div></form>`);
    dl.querySelector('form').addEventListener('submit', async (ev) => {
      ev.preventDefault();
      try { await api(`/facturas/${b.dataset.rechazar}/revision`, { metodo: 'PUT', datos: { decision: 'rechazada', comentario: ev.target.c.value } }); dl.close(); cargar(); }
      catch (e) { mensaje($('#msj'), e.message, 'error'); dl.close(); }
    });
  }));
  $$('[data-borrar]').forEach((b) => b.addEventListener('click', async () => {
    if (!confirm('¿Borrar esta factura?')) return;
    try { await api(`/facturas/${b.dataset.borrar}`, { metodo: 'DELETE' }); cargar(); } catch (e) { mensaje($('#msj'), e.message, 'error'); }
  }));
  $('#subirFac')?.addEventListener('click', () => subirFactura(d));

  pintarMedios($('#medios'), {
    entidad: 'olla', entidadId: o.id, medios: d.medios, puedeSubir: A.has('subir_foto'),
    usuarioId: ctx.usuario.id, puedeRevisar: ctx.tiene('medios.revisar'), alCambiar: cargar,
  });
}

function editar(o) {
  const dl = dialogo(`<h2>Editar olla</h2><form class="form">
    <label class="campo">Nombre<input name="nombre" required value="${esc(o.nombre)}"></label>
    <div class="dos"><label class="campo">Fecha<input name="fecha" type="date" required value="${esc(o.fecha)}"></label>
    <label class="campo">Platos estimados<input name="platos_estimados" type="number" min="0" value="${o.platos_estimados ?? ''}"></label></div>
    <label class="campo">Lugar<input name="lugar" required value="${esc(o.lugar)}"></label>
    <label class="campo">Barrio / localidad<input name="territorio" value="${esc(o.territorio || '')}"></label>
    <label class="campo">Descripción<textarea name="descripcion">${esc(o.descripcion || '')}</textarea></label>
    <div id="m"></div><div class="fila-acc"><button class="btn">Guardar</button><button type="button" class="btn sec" data-cerrar-dialogo>Cancelar</button></div></form>`);
  dl.querySelector('form').addEventListener('submit', async (e) => {
    e.preventDefault();
    try { await api('/ollas/' + id, { metodo: 'PUT', datos: Object.fromEntries(new FormData(e.target)) }); dl.close(); cargar(); }
    catch (err) { mensaje(dl.querySelector('#m'), err.message, 'error'); }
  });
}

function subirFactura(d) {
  const dl = dialogo(`<h2>Subir factura</h2><form class="form" id="ff">
    <label class="campo">Foto o PDF de la factura<input type="file" name="archivo" accept="image/*,application/pdf" required></label>
    <div class="fila-acc"><button type="button" class="btn sec peq" id="leer">Leer la factura con IA</button><span class="nota" id="leerNota">Toma la foto y la IA propone los datos; tú los revisas.</span></div>
    <div class="dos">
      <label class="campo">Tipo<select name="tipo">${d.tipos_factura.map((t) => `<option value="${t}">${TIPOS[t]}</option>`).join('')}</select></label>
      <label class="campo">Categoría<select name="categoria">${d.categorias.map((c) => `<option>${c}</option>`).join('')}</select></label>
    </div>
    <label class="campo">Proveedor<input name="proveedor" required maxlength="200"></label>
    <div class="dos"><label class="campo">NIT<input name="nit" maxlength="30"></label><label class="campo">N.º de factura<input name="numero" maxlength="60"></label></div>
    <div class="dos"><label class="campo">Fecha<input name="fecha" type="date"></label><label class="campo">Valor total (pesos)<input name="valor" type="number" min="1" required></label></div>
    <label class="campo">Qué se compró<input name="concepto" maxlength="300"></label>
    <label class="campo">XML de la factura electrónica (opcional)<input type="file" name="xml" accept=".xml,application/xml,text/xml"></label>
    <div id="m"></div>
    <div class="fila-acc"><button class="btn">Subir factura</button><button type="button" class="btn sec" data-cerrar-dialogo>Cancelar</button></div></form>`);
  const f = dl.querySelector('#ff');
  dl.querySelector('#leer').addEventListener('click', async (e) => {
    const a = f.archivo.files[0];
    if (!a) return mensaje(dl.querySelector('#m'), 'Primero elige la foto de la factura.', 'error');
    e.target.disabled = true; dl.querySelector('#leerNota').textContent = 'Leyendo…';
    try {
      const fd = new FormData(); fd.append('archivo', await comprimirImagen(a, 2000, 0.85));
      const r = await api('/ia/leer-factura', { metodo: 'POST', form: fd });
      if (r.modo === 'ia') {
        for (const k of ['proveedor', 'nit', 'numero', 'fecha', 'valor', 'concepto']) if (r[k]) f[k].value = r[k];
        dl.querySelector('#leerNota').textContent = 'Listo: revisa que los datos coincidan con la factura.';
      } else dl.querySelector('#leerNota').textContent = r.aviso || 'Llena los datos a mano.';
    } catch (err) { dl.querySelector('#leerNota').textContent = err.message; }
    e.target.disabled = false;
  });
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    const b = f.querySelector('button.btn:not(.sec)'); b.disabled = true;
    try {
      const fd = new FormData(f);
      const a = f.archivo.files[0];
      if (a && a.type.startsWith('image/')) fd.set('archivo', await comprimirImagen(a, 2000, 0.85));
      if (!f.xml.files.length) fd.delete('xml');
      await api(`/ollas/${id}/facturas`, { metodo: 'POST', form: fd });
      dl.close(); cargar();
    } catch (err) { mensaje(dl.querySelector('#m'), err.message, 'error'); b.disabled = false; }
  });
}
await cargar();
""")

# ---------------------------------------------------------------- Proyectos (lista)
P["proyectos.html"] = ("Proyectos", r"""
async function cargar() {
  const todos = qs.get('todos') === '1';
  const d = await api('/proyectos' + (todos ? '?todos=1' : ''));
  C.innerHTML = `
    <div class="fila-acc" style="justify-content:space-between"><h1>${todos ? 'Todos los proyectos' : 'Mis proyectos'}</h1><button class="btn" id="nuevo">+ Nuevo proyecto</button></div>
    ${d.puede_revisar ? `<div class="fila-acc"><a class="btn peq ${todos ? 'sec' : ''}" href="/app/proyectos">Mis proyectos</a><a class="btn peq ${todos ? '' : 'sec'}" href="/app/proyectos?todos=1">Todos (revisión)</a></div>` : ''}
    <p class="nota" style="margin:0">Flujo: borrador → enviado a revisión → coordinación publica o devuelve con comentarios.</p>
    ${d.proyectos.length ? `<div class="tarjeta tabla-caja"><table class="lista-proy"><thead><tr><th>Proyecto</th><th>Tema</th><th>Autor</th><th>Estado</th><th>Actualizado</th></tr></thead><tbody>
      ${d.proyectos.map((p) => `<tr><td><a href="/app/proyecto?id=${p.id}"><b>${esc(p.titulo)}</b></a></td><td>${esc(p.tema)}</td><td>${esc(p.autor_nombre || '')}</td>
      <td>${estado(p.estado, d.estados)}</td><td>${fecha(p.actualizado_en)}</td></tr>`).join('')}</tbody></table></div>`
      : '<div class="vacio">Todavía no hay proyectos. ¡Crea el primero!</div>'}`;
  $('#nuevo').addEventListener('click', () => nuevo(d.temas));
  if (qs.get('nuevo')) nuevo(d.temas);
}
function nuevo(temas) {
  const dl = dialogo(`<h2>Nuevo proyecto</h2><form class="form">
    <label class="campo">Nombre del proyecto<input name="titulo" required maxlength="150"></label>
    <label class="campo">Tema<select name="tema">${temas.map((t) => `<option>${t}</option>`).join('')}</select></label>
    <div id="m"></div><div class="fila-acc"><button class="btn">Crear</button><button type="button" class="btn sec" data-cerrar-dialogo>Cancelar</button></div></form>`);
  dl.querySelector('form').addEventListener('submit', async (e) => {
    e.preventDefault();
    try { const r = await api('/proyectos', { metodo: 'POST', datos: Object.fromEntries(new FormData(e.target)) }); location.href = '/app/proyecto?id=' + r.id; }
    catch (err) { mensaje(dl.querySelector('#m'), err.message, 'error'); }
  });
}
cargar();
""")

# ---------------------------------------------------------------- Proyecto (editor)
P["proyecto.html"] = ("Proyecto", r"""
const id = qs.get('id');
async function cargar() {
  let d;
  try { d = await api('/proyectos/' + encodeURIComponent(id)); }
  catch (e) { C.innerHTML = `<h1>Proyecto</h1><div class="msj error">${esc(e.message)}</div><a href="/app/proyectos">← Volver</a>`; return; }
  const p = d.proyecto, A = new Set(d.acciones), ed = A.has('editar');
  const dis = ed ? '' : 'disabled';
  C.innerHTML = `
    <a href="/app/proyectos">← Proyectos</a>
    <div class="fila-acc" style="justify-content:space-between"><h1>${esc(p.titulo)}</h1>${estado(p.estado, ESTADOS_PROYECTO)}</div>
    ${p.estado === 'publicado' ? `<p style="margin:0"><a href="/proyecto?id=${p.id}" target="_blank">Ver cómo se ve publicado →</a></p>` : ''}
    ${p.comentario_revision ? `<div class="msj info"><b>Comentario de coordinación:</b> ${esc(p.comentario_revision)}</div>` : ''}
    <div class="fila-acc" id="acciones"></div><div id="msj"></div>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:24px;align-items:start">
      <form class="tarjeta form" id="fp">
        <label class="campo">Nombre del proyecto<input name="titulo" required maxlength="150" value="${esc(p.titulo)}" ${dis}></label>
        <div class="dos"><label class="campo">Tema<select name="tema" ${dis}>${d.temas.map((t) => `<option ${t === p.tema ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
        <label class="campo">Año<input name="anio" maxlength="20" value="${esc(p.anio || '')}" ${dis}></label></div>
        <div class="dos"><label class="campo">Territorio<input name="territorio" maxlength="150" value="${esc(p.territorio || '')}" ${dis}></label>
        <label class="campo">¿A quién beneficia?<input name="beneficiarios" maxlength="200" value="${esc(p.beneficiarios || '')}" ${dis}></label></div>
        <label class="campo">Resumen (2 líneas)<textarea name="resumen" maxlength="300" style="min-height:70px" ${dis}>${esc(p.resumen || '')}</textarea></label>
        <label class="campo">Descripción<textarea name="descripcion" maxlength="5000" style="min-height:180px" ${dis}>${esc(p.descripcion || '')}</textarea></label>
        <label class="campo">Enlace externo (opcional: Instagram, web…)<input name="enlace_externo" type="url" placeholder="https://" value="${esc(p.enlace_externo || '')}" ${dis}></label>
        ${ed ? `<div id="mf"></div><button class="btn">Guardar cambios</button>${p.estado === 'publicado' && !ctx.tiene('proyectos.revisar') ? '<p class="nota" style="margin:0">Al guardar, el proyecto vuelve a revisión antes de publicarse de nuevo.</p>' : ''}` : ''}
      </form>
      <div style="display:grid;gap:24px">
        ${ed ? `<section class="tarjeta form"><h2 style="font-size:24px">Ayúdame a escribir con IA</h2>
          <label class="campo">Escribe tus notas como te salgan<textarea id="notas" placeholder="ej: cada sábado cocinamos con vecinos, unas 60 personas, los jóvenes ayudan y hacemos charla de huerta"></textarea></label>
          <button class="btn rojo" id="ia" type="button">Proponer texto</button><div id="iaRes"></div></section>` : ''}
        <section class="tarjeta form"><h2 style="font-size:24px">Foto de portada</h2>
          ${p.portada ? `<img src="${esc(p.portada)}" alt="Portada" style="border-radius:14px">` : '<p class="nota" style="margin:0">Sin portada.</p>'}
          ${ed ? `<form id="fport" class="form"><input type="file" name="archivo" accept="image/*" required aria-label="Foto de portada">
            <label class="check"><input type="checkbox" name="autorizacion" value="si" required> Tengo autorización de las personas que aparecen (y de sus acudientes si son menores).</label>
            <div id="mport"></div><button class="btn sec peq">Subir portada</button></form>` : ''}
        </section>
      </div>
    </div>
    <section class="tarjeta"><h2 style="font-size:26px;margin-bottom:12px">Fotos y videos</h2><div id="medios"></div></section>
    <section class="tarjeta"><h2 style="font-size:26px;margin-bottom:12px">Historial</h2>
      ${d.historial.map((h) => `<p style="margin:6px 0;font-size:14px"><span class="nota">${fecha(h.creado_en)}</span> — <b>${esc(h.usuario_nombre || '')}</b>: ${esc(h.accion)}${h.comentario ? ` <i>“${esc(h.comentario)}”</i>` : ''}</p>`).join('') || '<p class="nota">Sin movimientos.</p>'}</section>`;

  const BOT = { enviar: ['Enviar a revisión', ''], publicar: ['Publicar', 'ok'], devolver: ['Devolver con comentarios', 'sec'], archivar: ['Archivar', 'sec'] };
  $('#acciones').innerHTML = d.acciones.filter((a) => BOT[a]).map((a) => `<button class="btn ${BOT[a][1]}" data-acc="${a}">${BOT[a][0]}</button>`).join('');
  $('#acciones').addEventListener('click', (e) => {
    const a = e.target.closest('[data-acc]')?.dataset.acc; if (!a) return;
    const hacer = async (comentario) => {
      try { await api(`/proyectos/${id}/accion`, { metodo: 'POST', datos: { accion: a, comentario } }); cargar(); } catch (err) { mensaje($('#msj'), err.message, 'error'); }
    };
    if (a === 'devolver') {
      const dl = dialogo(`<h2>Devolver proyecto</h2><form class="form"><label class="campo">¿Qué debe corregir el autor?<textarea name="c" required></textarea></label>
        <div class="fila-acc"><button class="btn">Devolver</button><button type="button" class="btn sec" data-cerrar-dialogo>Cancelar</button></div></form>`);
      dl.querySelector('form').addEventListener('submit', (ev) => { ev.preventDefault(); hacer(ev.target.c.value); dl.close(); });
    } else hacer();
  });
  $('#fp').addEventListener('submit', async (e) => {
    e.preventDefault();
    try { await api('/proyectos/' + id, { metodo: 'PUT', datos: Object.fromEntries(new FormData(e.target)) }); mensaje($('#msj'), 'Cambios guardados.'); setTimeout(cargar, 600); }
    catch (err) { mensaje($('#mf'), err.message, 'error'); }
  });
  $('#ia')?.addEventListener('click', async (e) => {
    const notas = $('#notas').value.trim();
    if (!notas) return mensaje($('#iaRes'), 'Escribe primero algunas notas.', 'error');
    e.target.disabled = true; mensaje($('#iaRes'), 'Pensando…', 'info');
    try {
      const f = $('#fp');
      const r = await api('/ia/redactar', { metodo: 'POST', datos: { notas, titulo: f.titulo.value, territorio: f.territorio.value, beneficiarios: f.beneficiarios.value } });
      if (r.aviso) { mensaje($('#iaRes'), r.aviso, 'error'); }
      else {
        $('#iaRes').innerHTML = `<div class="msj info" style="display:grid;gap:8px">
          <b>Propuesta ${r.modo === 'demo' ? '(modo demo, sin IA conectada)' : 'de la IA'}</b>
          <div><b>Resumen:</b> ${esc(r.resumen)}</div><div style="white-space:pre-line"><b>Descripción:</b> ${esc(r.descripcion)}</div>
          <div><b>Etiquetas:</b> ${esc((r.etiquetas || []).join(', '))}</div>
          <div class="fila-acc"><button class="btn peq" id="usar" type="button">Usar este texto</button><span class="nota">Luego puedes ajustarlo y guardar.</span></div></div>`;
        $('#usar').addEventListener('click', () => { f.resumen.value = r.resumen || ''; f.descripcion.value = r.descripcion || ''; });
      }
    } catch (err) { mensaje($('#iaRes'), err.message, 'error'); }
    e.target.disabled = false;
  });
  $('#fport')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const fd = new FormData(); fd.append('archivo', await comprimirImagen(e.target.archivo.files[0])); fd.append('autorizacion', 'si');
      await api(`/proyectos/${id}/portada`, { metodo: 'POST', form: fd }); cargar();
    } catch (err) { mensaje($('#mport'), err.message, 'error'); }
  });
  pintarMedios($('#medios'), { entidad: 'proyecto', entidadId: p.id, medios: d.medios, puedeSubir: ed, usuarioId: ctx.usuario.id, puedeRevisar: ctx.tiene('medios.revisar'), alCambiar: cargar });
}
cargar();
""")

# ---------------------------------------------------------------- Fotos por aprobar
P["fotos.html"] = ("Fotos por aprobar", r"""
async function cargar() {
  const d = await api('/medios/pendientes');
  C.innerHTML = `<h1>Fotos y videos por aprobar</h1>
    <p class="nota" style="margin:0">Revisa que tengan autorización de imagen, que no expongan a menores sin permiso y que representen bien a la comunidad.</p>
    ${d.medios.length ? `<div class="galeria" style="grid-template-columns:repeat(auto-fill,minmax(260px,1fr))">${d.medios.map((m) => `
      <div class="tarjeta" style="padding:14px;display:grid;gap:8px">
        ${m.tipo === 'foto' ? `<img src="${esc(m.url)}" alt="${esc(m.descripcion || 'Foto')}" style="border-radius:12px;aspect-ratio:4/3;object-fit:cover">` : `<iframe class="video" src="${esc(m.url_video)}" title="Video" allowfullscreen></iframe>`}
        <span class="nota">${m.entidad === 'olla' ? 'Olla' : 'Proyecto'}: <b>${esc(m.entidad_nombre || '')}</b><br>Subido por ${esc(m.subido_por_nombre || '')} · ${fecha(m.creado_en)}
        ${m.tipo === 'foto' ? `<br>${m.autorizacion_imagen ? '✓ Declaró tener autorización de imagen' : '⚠ Sin declaración de autorización'}` : ''}</span>
        ${m.descripcion ? `<span>${esc(m.descripcion)}</span>` : ''}
        <div class="fila-acc"><button class="btn ok peq" data-d="aprobado" data-id="${m.id}">Publicar</button><button class="btn sec peq" data-d="rechazado" data-id="${m.id}">Rechazar</button></div>
      </div>`).join('')}</div>` : '<div class="vacio">No hay fotos ni videos pendientes.</div>'}`;
  $$('[data-d]').forEach((b) => b.addEventListener('click', async () => {
    await api(`/medios/${b.dataset.id}/revision`, { metodo: 'PUT', datos: { decision: b.dataset.d } }); cargar();
  }));
}
if (!ctx.tiene('medios.revisar')) C.innerHTML = '<div class="msj error">Tu rol no tiene acceso a esta sección.</div>'; else cargar();
""")

# ---------------------------------------------------------------- Reportes
P["reportes.html"] = ("Reportes de gastos", r"""
if (!ctx.tiene('reportes.ver')) { C.innerHTML = '<div class="msj error">Tu rol no tiene acceso a esta sección.</div>'; }
else {
  const d = await api('/reportes/gastos');
  const tp = d.ollas.reduce((s, o) => s + o.presupuesto, 0), tg = d.ollas.reduce((s, o) => s + o.gastado, 0);
  const totalCat = d.por_categoria.reduce((s, c) => s + c.total, 0) || 1;
  C.innerHTML = `<div class="fila-acc" style="justify-content:space-between"><h1>Reportes de gastos</h1>
      <a class="btn" href="/api/reportes/gastos?formato=csv">Descargar facturas (CSV para el contador)</a></div>
    <div class="kpis"><div class="kpi"><small>Presupuestado (todas las ollas)</small><b>${pesos(tp)}</b></div>
      <div class="kpi"><small>Gastado con facturas aprobadas</small><b>${pesos(tg)}</b></div>
      <div class="kpi"><small>Diferencia</small><b>${pesos(tp - tg)}</b></div></div>
    <section class="tarjeta tabla-caja"><h2 style="font-size:24px;margin-bottom:8px">Por olla</h2><table>
      <thead><tr><th>Olla</th><th>Fecha</th><th>Estado</th><th class="num">Presupuesto</th><th class="num">Gastado</th><th class="num">Diferencia</th><th class="num">Costo por plato</th></tr></thead>
      <tbody>${d.ollas.map((o) => `<tr><td><a href="/app/olla?id=${o.id}">${esc(o.nombre)}</a><br><span class="nota">${esc(o.responsable)}</span></td><td>${fecha(o.fecha)}</td>
        <td>${estado(o.estado, d.estados)}</td><td class="num">${pesos(o.presupuesto)}</td><td class="num">${pesos(o.gastado)}</td>
        <td class="num" style="color:${o.presupuesto - o.gastado < 0 ? 'var(--rojo)' : 'inherit'}">${pesos(o.presupuesto - o.gastado)}</td>
        <td class="num">${o.platos_servidos && o.gastado ? pesos(o.gastado / o.platos_servidos) : '—'}</td></tr>`).join('')}</tbody></table></section>
    <section class="tarjeta"><h2 style="font-size:24px;margin-bottom:12px">Por categoría (facturas aprobadas)</h2>
      ${d.por_categoria.map((c) => `<div style="margin:10px 0"><div class="fila-acc" style="justify-content:space-between"><span>${esc(c.categoria)}</span><b>${pesos(c.total)}</b></div>
        <div class="barra"><i style="width:${Math.round((c.total / totalCat) * 100)}%"></i></div></div>`).join('') || '<p class="nota">Sin datos aún.</p>'}</section>`;
}
""")

# ---------------------------------------------------------------- Mensajes
P["mensajes.html"] = ("Mensajes", r"""
const TIPOS = { voluntariado: 'Voluntariado', donacion: 'Donación', alianza: 'Alianza', inscripcion: 'Inscripción', otro: 'Otro' };
async function cargar() {
  const d = await api('/mensajes');
  C.innerHTML = `<h1>Mensajes del sitio</h1>${d.mensajes.map((m) => `
    <article class="tarjeta" style="display:grid;gap:8px;${m.atendido ? 'background:#fafafa;box-shadow:none;border:1px solid var(--borde)' : ''}">
      <div class="fila-acc" style="justify-content:space-between"><b>${esc(m.nombre)}</b><span class="estado ${m.atendido ? 'aprobado' : 'pendiente'}">${m.atendido ? 'Atendido' : 'Sin atender'}</span></div>
      <span class="nota">${esc(TIPOS[m.tipo] || m.tipo)} · ${fecha(m.creado_en)} · <a href="mailto:${esc(m.correo)}">${esc(m.correo)}</a>${m.telefono ? ' · ' + esc(m.telefono) : ''}</span>
      <p style="margin:0;white-space:pre-line">${esc(m.mensaje)}</p>
      <div class="fila-acc"><button class="btn sec peq" data-id="${m.id}" data-a="${m.atendido ? 0 : 1}">${m.atendido ? 'Marcar sin atender' : 'Marcar atendido'}</button>
        <button class="btn sec peq" data-borrar="${m.id}">Borrar</button></div>
    </article>`).join('') || '<div class="vacio">No hay mensajes.</div>'}`;
  $$('[data-borrar]').forEach((b) => b.addEventListener('click', () => {
    const m = d.mensajes.find((y) => y.id == b.dataset.borrar);
    confirmar(`¿Borrar el mensaje de ${m.nombre}?`, 'Se eliminan también su correo y teléfono. No se puede deshacer.', 'Sí, borrar', async () => { await api('/mensajes/' + m.id, { metodo: 'DELETE' }); cargar(); });
  }));
  $$('[data-a]').forEach((b) => b.addEventListener('click', async () => { await api('/mensajes/' + b.dataset.id, { metodo: 'PUT', datos: { atendido: b.dataset.a === '1' } }); cargar(); }));
}
if (!ctx.tiene('mensajes.ver')) C.innerHTML = '<div class="msj error">Tu rol no tiene acceso a esta sección.</div>'; else cargar();
""")

# ---------------------------------------------------------------- Agenda (eventos y noticias)
P["agenda.html"] = ("Agenda", r"""
let D;
const hoy = () => D.ahora;
const fl = (s) => (s ? new Intl.DateTimeFormat('es-CO', { timeZone: 'America/Bogota', day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }).format(new Date(s + ':00-05:00')) : '');
function etiqueta(p) {
  if (!p.publicado) return '<span class="estado cancelada">Borrador</span>';
  if (p.tipo === 'noticia') return '<span class="estado aprobado">Noticia</span>';
  return (p.fecha_fin || p.fecha_inicio) >= hoy() ? '<span class="estado pendiente">Próximo</span>' : '<span class="estado">Ya pasó</span>';
}
async function cargar() {
  D = await api('/agenda');
  C.innerHTML = `<div class="fila-acc" style="justify-content:space-between"><h1>Agenda</h1><button class="btn" id="nuevo">+ Nueva publicación</button></div>
    <p class="nota" style="margin:0">Eventos y noticias que se ven en la página <a href="/agenda" target="_blank">Agenda</a>. Las ollas realizadas aparecen allí solas.</p>
    <div id="msj"></div>
    <div class="tarjeta tabla-caja"><table class="lista-proy"><thead><tr><th>Título</th><th>Tipo</th><th>Fecha</th><th>Estado</th><th><span class="sr">Acciones</span></th></tr></thead><tbody>
    ${D.publicaciones.map((p) => `<tr><td><b>${esc(p.titulo)}</b></td><td>${p.tipo === 'evento' ? 'Evento' : 'Noticia'}</td><td>${esc(fl(p.fecha_inicio))}</td><td>${etiqueta(p)}</td>
      <td><div class="fila-acc"><button class="btn sec peq" data-ed="${p.id}">Editar</button><button class="btn sec peq" data-bo="${p.id}">Quitar</button></div></td></tr>`).join('')
      || '<tr><td colspan="5"><div class="vacio">Aún no hay publicaciones.</div></td></tr>'}</tbody></table></div>`;
  $('#nuevo').addEventListener('click', () => formulario());
  $$('[data-ed]').forEach((b) => b.addEventListener('click', () => formulario(D.publicaciones.find((x) => x.id == b.dataset.ed))));
  $$('[data-bo]').forEach((b) => b.addEventListener('click', () => {
    const p = D.publicaciones.find((x) => x.id == b.dataset.bo);
    const dl = dialogo(`<h2>¿Quitar “${esc(p.titulo)}”?</h2><p>Se borra de la agenda y no se puede deshacer. Si solo quieres ocultarla, edítala y desmarca “Publicada”.</p>
      <div class="fila-acc"><button class="btn" id="si">Sí, quitar</button><button type="button" class="btn sec" data-cerrar-dialogo>Cancelar</button></div>`);
    dl.querySelector('#si').addEventListener('click', async () => { await api('/agenda/' + p.id, { metodo: 'DELETE' }); dl.close(); cargar(); });
  }));
}
function formulario(p = { tipo: 'evento', publicado: 1 }) {
  const v = (k) => esc(p[k] || '');
  const dl = dialogo(`<h2>${p.id ? 'Editar publicación' : 'Nueva publicación'}</h2>
    <form class="form">
      <div class="dos"><label class="campo">Tipo<select name="tipo"><option value="evento" ${p.tipo === 'evento' ? 'selected' : ''}>Evento</option><option value="noticia" ${p.tipo === 'noticia' ? 'selected' : ''}>Noticia</option></select></label>
        <label class="campo" style="align-self:end;flex-direction:row;gap:8px;align-items:center"><input type="checkbox" name="publicado" ${p.publicado ? 'checked' : ''} style="width:auto"> Publicada</label></div>
      <label class="campo">Título<input name="titulo" required maxlength="160" value="${v('titulo')}"></label>
      <div class="dos"><label class="campo"><span data-l-ini>Empieza</span><input type="datetime-local" name="fecha_inicio" required value="${v('fecha_inicio')}"></label>
        <label class="campo solo-evento">Termina (opcional)<input type="datetime-local" name="fecha_fin" value="${v('fecha_fin')}"></label></div>
      <label class="campo solo-evento">Lugar<input name="lugar" maxlength="200" value="${v('lugar')}" placeholder="Dirección, barrio, ciudad"></label>
      <label class="campo">Resumen<textarea name="resumen" maxlength="600" rows="3">${v('resumen')}</textarea></label>
      <details><summary class="nota" style="cursor:pointer">En inglés (opcional)</summary>
        <label class="campo">Título en inglés<input name="titulo_en" maxlength="160" value="${v('titulo_en')}"></label>
        <label class="campo">Resumen en inglés<textarea name="resumen_en" maxlength="600" rows="2">${v('resumen_en')}</textarea></label></details>
      <label class="campo">Foto (opcional)<input type="file" name="foto" accept="image/*"></label>
      <label class="campo" style="flex-direction:row;gap:8px;align-items:flex-start"><input type="checkbox" name="autorizacion" style="width:auto;margin-top:4px"> <span class="nota" style="margin:0">Tengo autorización de las personas que aparecen en la foto (y de sus acudientes si son menores).</span></label>
      <div id="m"></div>
      <div class="fila-acc"><button class="btn">Guardar</button><button type="button" class="btn sec" data-cerrar-dialogo>Cancelar</button></div>
    </form>`);
  const f = dl.querySelector('form');
  const tipo = () => { const ev = f.tipo.value === 'evento'; dl.querySelectorAll('.solo-evento').forEach((e) => (e.style.display = ev ? '' : 'none')); dl.querySelector('[data-l-ini]').textContent = ev ? 'Empieza' : 'Fecha'; };
  f.tipo.addEventListener('change', tipo); tipo();
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    const datos = Object.fromEntries(new FormData(f)); datos.publicado = f.publicado.checked;
    const foto = f.foto.files[0];
    try {
      if (foto && !f.autorizacion.checked) throw new Error('Confirma la autorización de la foto.');
      let id = p.id;
      if (id) await api('/agenda/' + id, { metodo: 'PUT', datos });
      else id = (await api('/agenda', { metodo: 'POST', datos })).id;
      if (foto) { const fd = new FormData(); fd.append('archivo', await comprimirImagen(foto, 1600, 0.82)); fd.append('autorizacion', 'si'); await api('/agenda/' + id + '/foto', { metodo: 'POST', form: fd }); }
      dl.close(); cargar();
    } catch (err) { mensaje(dl.querySelector('#m'), err.message, 'error'); }
  });
}
if (!ctx.tiene('agenda.gestionar')) C.innerHTML = '<div class="msj error">Tu rol no tiene acceso a esta sección.</div>'; else cargar();
""")

# ---------------------------------------------------------------- Usuarios y roles
P["usuarios.html"] = ("Usuarios y roles", r"""
async function cargar() {
  const d = await api('/usuarios');
  const opRol = (sel) => Object.entries(d.roles).map(([k, r]) => `<option value="${k}" ${k === sel ? 'selected' : ''}>${esc(r.nombre)}</option>`).join('');
  C.innerHTML = `<div class="fila-acc" style="justify-content:space-between"><h1>Usuarios y roles</h1><button class="btn" id="nuevo">+ Nuevo usuario</button></div>
    <details class="tarjeta roles-info"${matchMedia('(max-width: 700px)').matches ? '' : ' open'}><summary>Qué puede hacer cada rol</summary>
      ${Object.values(d.roles).map((r) => `<p style="margin:6px 0"><b>${esc(r.nombre)}:</b> ${esc(r.descripcion)}</p>`).join('')}</details>
    <div id="msj"></div>
    <div class="tarjeta tabla-caja"><table class="lista-usu"><thead><tr><th>Nombre</th><th>Correo</th><th>Rol</th><th>Estado</th><th><span class="sr">Acciones</span></th></tr></thead><tbody>
      ${d.usuarios.map((u) => `<tr><td><b>${esc(u.nombre)}</b></td><td>${esc(u.correo)}</td>
        <td><select data-rol="${u.id}" aria-label="Rol de ${esc(u.nombre)}">${opRol(u.rol)}</select></td>
        <td>${u.activo ? '<span class="estado aprobado">Activo</span>' : '<span class="estado cancelada">Inactivo</span>'}</td>
        <td><div class="fila-acc"><button class="btn sec peq" data-act="${u.id}" data-v="${u.activo ? 0 : 1}">${u.activo ? 'Desactivar' : 'Activar'}</button>
          <button class="btn sec peq" data-clave="${u.id}">Nueva contraseña</button></div></td></tr>`).join('')}</tbody></table></div>`;
  const put = async (id, datos) => { try { await api('/usuarios/' + id, { metodo: 'PUT', datos }); cargar(); } catch (e) { mensaje($('#msj'), e.message, 'error'); } };
  const quien = (id) => d.usuarios.find((u) => u.id == id);
  $$('[data-rol]').forEach((s) => s.addEventListener('change', () => {
    const u = quien(s.dataset.rol), r = d.roles[s.value];
    confirmar(`¿Cambiar el rol de ${u.nombre}?`, `Pasa de ${d.roles[u.rol].nombre} a ${r.nombre}. ${r.descripcion}`, 'Sí, cambiar', () => put(u.id, { rol: s.value }), () => (s.value = u.rol));
  }));
  $$('[data-act]').forEach((b) => b.addEventListener('click', () => {
    const u = quien(b.dataset.act);
    if (b.dataset.v === '1') return put(u.id, { activo: true });
    confirmar(`¿Desactivar a ${u.nombre}?`, 'No podrá entrar y se cierra su sesión. Puedes activarla de nuevo cuando quieras.', 'Sí, desactivar', () => put(u.id, { activo: false }));
  }));
  $$('[data-clave]').forEach((b) => b.addEventListener('click', () => {
    const dl = dialogo(`<h2>Nueva contraseña</h2><form class="form"><label class="campo">Contraseña (mín. 10 caracteres)<input name="c" type="text" minlength="10" required autocomplete="off"></label>
      <p class="nota" style="margin:0">Compártela con la persona por un canal seguro; ella puede cambiarla en "Mi cuenta".</p>
      <div class="fila-acc"><button class="btn">Guardar</button><button type="button" class="btn sec" data-cerrar-dialogo>Cancelar</button></div></form>`);
    dl.querySelector('form').addEventListener('submit', (e) => { e.preventDefault(); put(b.dataset.clave, { clave: e.target.c.value }); dl.close(); });
  }));
  $('#nuevo').addEventListener('click', () => {
    const dl = dialogo(`<h2>Nuevo usuario</h2><form class="form">
      <label class="campo">Nombre<input name="nombre" required maxlength="120"></label>
      <label class="campo">Correo<input name="correo" type="email" required></label>
      <div class="dos"><label class="campo">Rol<select name="rol">${opRol('miembro')}</select></label><label class="campo">Teléfono (opcional)<input name="telefono"></label></div>
      <label class="campo">Contraseña inicial (mín. 10)<input name="clave" type="text" minlength="10" required autocomplete="off"></label>
      <div id="m"></div><div class="fila-acc"><button class="btn">Crear</button><button type="button" class="btn sec" data-cerrar-dialogo>Cancelar</button></div></form>`);
    dl.querySelector('form').addEventListener('submit', async (e) => {
      e.preventDefault();
      try { await api('/usuarios', { metodo: 'POST', datos: Object.fromEntries(new FormData(e.target)) }); dl.close(); cargar(); }
      catch (err) { mensaje(dl.querySelector('#m'), err.message, 'error'); }
    });
  });
}
if (!ctx.tiene('usuarios.gestionar')) C.innerHTML = '<div class="msj error">Solo administración gestiona usuarios.</div>'; else cargar();
""")

# ---------------------------------------------------------------- Mi cuenta
P["cuenta.html"] = ("Mi cuenta", r"""
C.innerHTML = `<h1>Mi cuenta</h1>
  <section class="tarjeta"><p style="margin:0"><b>${esc(ctx.usuario.nombre)}</b> · ${esc(ctx.usuario.correo)}</p>
  <p class="nota">Rol: <b>${esc(ctx.rol.nombre)}</b> — ${esc(ctx.rol.descripcion)}</p></section>
  <form class="tarjeta form" id="f" style="max-width:480px"><h2 style="font-size:24px">Cambiar contraseña</h2>
    <label class="campo">Contraseña actual<input name="actual" type="password" required autocomplete="current-password"></label>
    <label class="campo">Nueva contraseña (mín. 10)<input name="nueva" type="password" minlength="10" required autocomplete="new-password"></label>
    <div id="m"></div><button class="btn">Guardar</button></form>`;
$('#f').addEventListener('submit', async (e) => {
  e.preventDefault();
  try { await api('/auth/cambiar-clave', { metodo: 'POST', datos: Object.fromEntries(new FormData(e.target)) }); mensaje($('#m'), 'Contraseña actualizada. Cerramos tu sesión en los demás dispositivos.'); e.target.reset(); }
  catch (err) { mensaje($('#m'), err.message, 'error'); }
});
""")

for nombre, (titulo, js) in P.items():
    with open(os.path.join(RAIZ, nombre), "w") as f:
        f.write(PLANTILLA.format(titulo=titulo, js=js.strip()))
    print("ok", nombre)


# Los scripts en línea pasan a archivos propios (requisito de la política de seguridad CSP)
import sys as _sys, os as _os
_sys.path.insert(0, _os.path.dirname(_os.path.abspath(__file__)))
import extraer_scripts
print('scripts extraídos:', extraer_scripts.todo())
