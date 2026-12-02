// Script de la página /app/index.html (generado por scripts/extraer_scripts.py)
import { api, esc, pesos, fecha, numero, mensaje, comprimirImagen, $, $$ } from '/js/comun.js';
import { iniciarPanel, estado, dialogo, ESTADOS_OLLA, ESTADOS_PROYECTO } from '/js/panel.js';
import { pintarMedios } from '/js/medios.js';
const ctx = await iniciarPanel();
const C = $('#contenido');
const qs = new URLSearchParams(location.search);
const t = await api('/tablero');
C.innerHTML = `
  <div><h1>Hola, ${esc(ctx.usuario.nombre.split(' ')[0])}</h1>
  <p class="nota">Tu rol: <b>${esc(ctx.rol.nombre)}</b> — ${esc(ctx.rol.descripcion)}</p></div>
  <section><h2 style="font-size:26px;margin-bottom:12px">Lo que necesita tu atención</h2>
    ${t.pendientes.length ? `<div class="pendientes">${t.pendientes.map((p) => `<a class="pendiente-item" href="${p.enlace}"><b>${p.n}</b>${esc(p.texto)}</a>`).join('')}</div>`
      : '<div class="vacio">Todo al día. No tienes nada pendiente.</div>'}
  </section>
  <div class="fila-acc">
    ${ctx.tiene('ollas.crear') ? '<a class="btn" href="/app/ollas.html?nueva=1">+ Nueva olla</a>' : ''}
    <a class="btn sec" href="/app/proyectos.html?nuevo=1">+ Nuevo proyecto</a>
  </div>
  <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:24px">
    ${t.mis_ollas.length ? `<section class="tarjeta"><h2 style="font-size:24px;margin-bottom:12px">Ollas recientes</h2>
      ${t.mis_ollas.map((o) => `<p class="fila-acc" style="justify-content:space-between;margin:8px 0"><a href="/app/olla.html?id=${o.id}">${esc(o.nombre)}</a>${estado(o.estado, ESTADOS_OLLA)}</p>`).join('')}
      <a href="/app/ollas.html">Ver todas →</a></section>` : ''}
    <section class="tarjeta"><h2 style="font-size:24px;margin-bottom:12px">Mis proyectos</h2>
      ${t.mis_proyectos.map((p) => `<p class="fila-acc" style="justify-content:space-between;margin:8px 0"><a href="/app/proyecto.html?id=${p.id}">${esc(p.titulo)}</a>${estado(p.estado, ESTADOS_PROYECTO)}</p>`).join('') || '<p class="nota">Aún no has creado proyectos.</p>'}
      <a href="/app/proyectos.html">Ver mis proyectos →</a></section>
  </div>`;
