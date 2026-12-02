// Script de la página /app/proyectos.html (generado por scripts/extraer_scripts.py)
import { api, esc, pesos, fecha, numero, mensaje, comprimirImagen, $, $$ } from '/js/comun.js';
import { iniciarPanel, estado, dialogo, ESTADOS_OLLA, ESTADOS_PROYECTO } from '/js/panel.js';
import { pintarMedios } from '/js/medios.js';
const ctx = await iniciarPanel();
const C = $('#contenido');
const qs = new URLSearchParams(location.search);
async function cargar() {
  const todos = qs.get('todos') === '1';
  const d = await api('/proyectos' + (todos ? '?todos=1' : ''));
  C.innerHTML = `
    <div class="fila-acc" style="justify-content:space-between"><h1>${todos ? 'Todos los proyectos' : 'Mis proyectos'}</h1><button class="btn" id="nuevo">+ Nuevo proyecto</button></div>
    ${d.puede_revisar ? `<div class="fila-acc"><a class="btn peq ${todos ? 'sec' : ''}" href="/app/proyectos.html">Mis proyectos</a><a class="btn peq ${todos ? '' : 'sec'}" href="/app/proyectos.html?todos=1">Todos (revisión)</a></div>` : ''}
    <p class="nota" style="margin:0">Flujo: borrador → enviado a revisión → coordinación publica o devuelve con comentarios.</p>
    ${d.proyectos.length ? `<div class="tarjeta tabla-caja"><table class="lista-proy"><thead><tr><th>Proyecto</th><th>Tema</th><th>Autor</th><th>Estado</th><th>Actualizado</th></tr></thead><tbody>
      ${d.proyectos.map((p) => `<tr><td><a href="/app/proyecto.html?id=${p.id}"><b>${esc(p.titulo)}</b></a></td><td>${esc(p.tema)}</td><td>${esc(p.autor_nombre || '')}</td>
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
    try { const r = await api('/proyectos', { metodo: 'POST', datos: Object.fromEntries(new FormData(e.target)) }); location.href = '/app/proyecto.html?id=' + r.id; }
    catch (err) { mensaje(dl.querySelector('#m'), err.message, 'error'); }
  });
}
cargar();
