// Script de la página /contacto.html (generado por scripts/extraer_scripts.py)
import { api, esc, numero, pesos, fecha, montarSitio, tarjetaProyecto, mensaje, revisarFormulario, icono, $, $$ } from '/js/comun.js';
montarSitio();
const OPC = [
  ['voluntariado', 'corazon', 'Ser voluntario', 'Pon tus manos en las ollas y actividades', 'Cuéntanos qué te gustaría hacer y qué días tienes disponibles.'],
  ['inscripcion', 'idea', 'Inscribirme', 'En un programa de la fundación', 'Cuéntanos por qué te interesa este programa.'],
  ['donacion', 'moneda', 'Donar', 'Dinero, mercados o materiales', 'Cuéntanos qué te gustaría aportar.'],
  ['alianza', 'alianza', 'Ser aliado', 'Empresas y organizaciones', 'Cuéntanos sobre tu organización y qué te gustaría construir con nosotros.'],
  ['otro', 'mensaje', 'Otra cosa', 'Preguntas, ideas o propuestas', 'Escribe tu pregunta o idea.'],
];
$('#opciones').innerHTML = OPC.map(([v, ic, t, sub], i) => `<div class="opcion"${i === OPC.length - 1 ? ' style="grid-column:1/-1"' : ''}>
  <input type="radio" name="op" id="op-${v}" value="${v}"><label for="op-${v}"><span class="icono">${icono(ic)}</span><span><b>${t}</b><small>${sub}</small></span></label></div>`).join('');
$$('.canal .icono').forEach((e) => (e.innerHTML = icono(e.dataset.i)));
// Si la lista de programas no carga, el formulario sigue funcionando
const progs = await api('/publico/programas').then((r) => r.programas).catch(() => [{ nombre: 'Aún no sé cuál' }]);
$('#sel-programa').innerHTML = progs.map((p) => `<option>${esc(p.nombre)}</option>`).join('');
const ventana = $('#ventana');
const abrir = () => { if (!ventana.open) { $('#f').classList.remove('oculto'); $('#gracias').classList.add('oculto'); mensaje($('#msj'), ''); ventana.showModal(); document.body.classList.add('sin-scroll'); } };
const cerrar = () => ventana.close();
ventana.addEventListener('close', () => {
  document.body.classList.remove('sin-scroll');
  $$('#opciones input').forEach((i) => (i.checked = false));
});
$('#cerrar').addEventListener('click', cerrar);
function elegir(v) {
  const o = OPC.find((x) => x[0] === v) || OPC[0];
  $('#op-' + o[0]).checked = true;
  $('#tipo').value = o[0];
  $('#titulo-ventana').textContent = o[2];
  $('#icono-ventana').innerHTML = icono(o[1]);
  $('#mensaje').placeholder = o[4];
  $('#campo-programa').classList.toggle('oculto', o[0] !== 'inscripcion');
}
// Tocar una opción abre la ventana del formulario (también si ya estaba marcada)
$('#opciones').addEventListener('click', (e) => {
  const inp = e.target.closest('.opcion')?.querySelector('input');
  if (!inp) return;
  elegir(inp.value);
  abrir();
  if (matchMedia('(hover: hover)').matches) setTimeout(() => ventana.querySelector('input[name=nombre]')?.focus(), 50); // en celular no se abre el teclado de golpe
});
const q = new URLSearchParams(location.search);
elegir(q.get('tipo') || 'voluntariado');
if (q.get('tipo')) abrir(); else $$('#opciones input').forEach((i) => (i.checked = false));
if (q.get('evento')) $('#mensaje').value = (document.documentElement.lang === 'en' ? 'I want to join: ' : 'Quiero apuntarme a: ') + q.get('evento') + '. ';
if (q.get('programa')) {
  $('#sel-programa').value = q.get('programa');
  if (q.get('tipo') === 'otro') $('#mensaje').value = 'Tengo una pregunta sobre ' + q.get('programa') + ': ';
}
$('#f').addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!revisarFormulario(e.target)) return;
  const datos = Object.fromEntries(new FormData(e.target));
  if (datos.tipo === 'inscripcion') datos.mensaje = `Programa: ${datos.programa}
${datos.mensaje}`;
  delete datos.programa;
  const b = e.target.querySelector('button'); b.disabled = true;
  try {
    await api('/publico/contacto', { metodo: 'POST', datos });
    e.target.reset();
    b.disabled = false;
    $('#f').classList.add('oculto');
    $('#gracias').innerHTML = `<div class="icono">${icono('check', 'style="width:36px;height:36px"')}</div>
      <h2 tabindex="-1">¡Gracias, ${esc(datos.nombre.split(' ')[0])}!</h2><p style="margin:0">Recibimos tu mensaje. La coordinación te contactará pronto.</p>
      <button type="button" class="btn sec" id="listo">Listo</button>`;
    $('#gracias').classList.remove('oculto');
    $('#gracias h2').focus();
    $('#listo').addEventListener('click', cerrar);
  } catch (err) { mensaje($('#msj'), err.message, 'error'); b.disabled = false; }
});
