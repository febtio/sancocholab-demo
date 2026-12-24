// Script de la página /app/reportes.html (generado por scripts/extraer_scripts.py)
import { api, esc, pesos, fecha, numero, mensaje, comprimirImagen, $, $$ } from '/js/comun.js';
import { iniciarPanel, estado, dialogo, confirmar, ESTADOS_OLLA, ESTADOS_PROYECTO } from '/js/panel.js';
import { pintarMedios } from '/js/medios.js';
const ctx = await iniciarPanel();
const C = $('#contenido');
const qs = new URLSearchParams(location.search);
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
