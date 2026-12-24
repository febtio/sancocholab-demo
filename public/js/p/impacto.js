// Script de la página /impacto.html (generado por scripts/extraer_scripts.py)
import { api, esc, numero, pesos, fecha, montarSitio, tarjetaProyecto, mensaje, revisarFormulario, icono, $, $$ } from '/js/comun.js';
montarSitio();
const d = await api('/publico/impacto');
$$('.cargando').forEach((e) => e.classList.remove('cargando'));
const c = d.cifras;
$('#kpis').innerHTML = [
  ['Ollas realizadas', numero(c.ollas_realizadas)], ['Platos servidos', numero(c.platos_servidos)], ['Manos voluntarias', numero(c.manos_voluntarias)],
  ['Invertido en ollas cerradas', pesos(c.invertido_cerradas)], ['Costo promedio por plato', c.costo_por_plato ? pesos(c.costo_por_plato) : '—'],
].map(([t, v]) => `<div class="kpi"><small>${t}</small><b>${v}</b></div>`).join('');
$('#ollas').innerHTML = d.ollas.map((o) => `
  <article class="tarjeta" style="display:grid;gap:12px">
    <div class="fila-acc" style="justify-content:space-between"><h3 style="font-size:22px;color:var(--vino)">${esc(o.nombre)}</h3><span class="nota">${fecha(o.fecha)} · ${esc(o.lugar)}</span></div>
    <div class="fila-acc"><span><b>${numero(o.platos_servidos)}</b> platos</span><span><b>${numero(o.voluntarios)}</b> voluntarios</span>
      <span>${o.invertido !== null ? `<b>${pesos(o.invertido)}</b> invertidos (revisado por tesorería)` : '<span class="estado en_revision">Gastos en revisión</span>'}</span></div>
    ${o.fotos.length ? `<div class="galeria">${o.fotos.map((f) => `<img src="${esc(f.url)}" alt="${esc(f.descripcion || 'Foto de la olla')}" loading="lazy">`).join('')}</div>` : ''}
  </article>`).join('') || '<div class="vacio">Aún no hay ollas registradas.</div>';
