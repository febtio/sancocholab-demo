// Script de la página /proyectos.html (generado por scripts/extraer_scripts.py)
import { api, esc, numero, pesos, fecha, montarSitio, tarjetaProyecto, mensaje, revisarFormulario, icono, $, $$ } from '/js/comun.js';
montarSitio();
let tema = '';
async function cargar() {
  const p = new URLSearchParams();
  if (tema) p.set('tema', tema);
  const q = $('#q').value.trim();
  if (q) p.set('q', q);
  const d = await api('/publico/proyectos?' + p);
  $('#temas').innerHTML = ['', ...d.temas].map((t) =>
    `<button type="button" class="btn peq ${t === tema ? '' : 'sec'}" aria-pressed="${t === tema}" data-t="${esc(t)}">${esc(t || 'Todos')}</button>`).join('');
  $('#lista').classList.remove('cargando');
  $('#cuantos').textContent = `${d.proyectos.length} proyectos encontrados`;
  $('#lista').innerHTML = d.proyectos.map(tarjetaProyecto).join('') || '<div class="vacio">No hay proyectos con ese filtro.</div>';
}
$('#temas').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { tema = b.dataset.t; cargar(); } });
$('#buscar').addEventListener('submit', (e) => { e.preventDefault(); cargar(); });
let t; $('#q').addEventListener('input', () => { clearTimeout(t); t = setTimeout(cargar, 350); });
cargar();
