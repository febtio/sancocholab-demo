// Script de la página /app/olla.html (generado por scripts/extraer_scripts.py)
import { api, esc, pesos, fecha, numero, mensaje, comprimirImagen, $, $$ } from '/js/comun.js';
import { iniciarPanel, estado, dialogo, confirmar, ESTADOS_OLLA, ESTADOS_PROYECTO } from '/js/panel.js';
import { pintarMedios } from '/js/medios.js';
const ctx = await iniciarPanel();
const C = $('#contenido');
const qs = new URLSearchParams(location.search);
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
