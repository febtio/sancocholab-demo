// Script de la página /app/ollas.html (generado por scripts/extraer_scripts.py)
import { api, esc, pesos, fecha, numero, mensaje, comprimirImagen, $, $$ } from '/js/comun.js';
import { iniciarPanel, estado, dialogo, confirmar, ESTADOS_OLLA, ESTADOS_PROYECTO } from '/js/panel.js';
import { pintarMedios } from '/js/medios.js';
const ctx = await iniciarPanel();
const C = $('#contenido');
const qs = new URLSearchParams(location.search);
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
