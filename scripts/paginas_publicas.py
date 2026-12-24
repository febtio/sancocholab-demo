"""Genera las páginas públicas secundarias con la misma cabecera. Uso: python3 scripts/paginas_publicas.py"""
import os

RAIZ = os.path.join(os.path.dirname(__file__), "..", "public")

CABEZA = """<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{titulo} — SancochoLab</title>
<meta name="description" content="{desc}">
<link rel="icon" href="/img/favicon.svg" type="image/svg+xml">
<link rel="manifest" href="/manifest.webmanifest">
<meta name="theme-color" content="#A70D3C">
<link rel="apple-touch-icon" href="/iconos/icono-180.png">
<meta name="apple-mobile-web-app-title" content="SancochoLab">
<link rel="stylesheet" href="/css/estilo.css">
</head>
<body>
<main id="principal" tabindex="-1">
{cuerpo}
</main>
<script type="module">
import {{ api, esc, numero, pesos, fecha, montarSitio, tarjetaProyecto, mensaje, revisarFormulario, icono, $, $$ }} from '/js/comun.js';
montarSitio();
{js}
</script>
</body>
</html>
"""

PAGINAS = {}

PAGINAS["nosotros.html"] = ("Nosotros", "Quiénes somos: SancochoLab, una comunidad que construye desde lo cotidiano y lo simbólico.", """
<section class="cont cabecera-pag">
  <div class="antetitulo">Nosotros</div>
  <h1 class="titulo-grande">Más que un proyecto:<br>una comunidad</h1>
  <p>SancochoLab nace del deseo de construir juntos, desde lo cotidiano y lo simbólico, formas más justas, afectivas y resilientes de habitar el mundo.</p>
</section>
<section class="seccion blanca">
  <div class="cont" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:32px">
    <div><h2 style="font-size:26px;color:var(--vino);text-transform:uppercase">Por qué un sancocho</h2>
      <p>Un sancocho se hace entre muchos: cada quien trae un ingrediente, y el resultado es más que la suma de las partes. Así entendemos la comunidad.</p>
      <p class="nota">[Texto de historia de la fundación: pendiente de que el fundador lo revise y complete.]</p></div>
    <div><h2 style="font-size:26px;color:var(--vino);text-transform:uppercase">Lo que hacemos</h2>
      <p>Ollas comunitarias, formación, voluntariado y proyectos creados por jóvenes de la comunidad.</p>
      <p><a href="/programas">Conoce los programas →</a></p></div>
    <div><h2 style="font-size:26px;color:var(--vino);text-transform:uppercase">Equipo y aliados</h2>
      <p class="nota">[Fotos y nombres del equipo y logos de aliados: pendientes.]</p></div>
  </div>
</section>
""", "")

PAGINAS["programas.html"] = ("Programas", "Programas gratuitos de SancochoLab: ollas comunitarias, Sancochando ideas, voluntariado y formación. Inscríbete.", """
<section class="cont cabecera-pag">
  <div class="antetitulo">Participa · todo es gratis</div>
  <h1 class="titulo-grande">Encuentra tu lugar<br>en la olla</h1>
  <p>Cocinar, crear, aprender o dar una mano: cada programa es una puerta de entrada a la comunidad. Elige el tuyo.</p>
  <div class="como-funciona" aria-label="Cómo funciona">
    <span class="cf-tit">Cómo funciona</span>
    <ol class="cf-pasos">
      <li><span class="cf-ico" data-i="puntero"></span><span><b>Elige</b> un programa</span></li>
      <li><span class="cf-ico" data-i="lapiz"></span><span><b>Inscríbete</b> en un minuto</span></li>
      <li><span class="cf-ico" data-i="mensaje"></span><span><b>La coordinación</b> te escribe</span></li>
    </ol>
  </div>
</section>
<section class="cont cargando" style="padding-bottom:64px" id="lista" data-alto="alto"></section>
""", """
const VIS = [
  [/olla/i, 'olla', 'linear-gradient(135deg,#A70D3C,#7d0a2d)'],
  [/idea|sancoch/i, 'idea', 'linear-gradient(135deg,#DF3131,#a71d1d)'],
  [/volunt/i, 'corazon', 'linear-gradient(135deg,#323232,#141414)'],
  [/forma/i, 'libro', 'linear-gradient(135deg,#7d0a2d,#4a0619)'],
];
$$('.cf-ico').forEach((e) => (e.innerHTML = icono(e.dataset.i)));
$$('.cf-ico').forEach((e) => (e.innerHTML = icono(e.dataset.i)));
const d = await api('/publico/programas');
$('#lista').classList.remove('cargando');
$('#lista').innerHTML = d.programas.map((p, i) => {
  const [, ic, fondo] = VIS.find(([re]) => re.test(p.nombre)) || VIS[i % 4];
  const chips = [p.costo && `<span class="chip dest">${icono('check')}${esc(p.costo)}</span>`, p.duracion && `<span class="chip">${icono('calendario')}${esc(p.duracion)}</span>`, (() => { const m = (p.meta || '').replace(p.duracion || '\u0000', '').replace(/^\s*·\s*|\s*·\s*$/g, '').trim(); return m && `<span class="chip">${esc(m)}</span>`; })()].filter(Boolean).join('');
  return `<article class="programa" id="p${p.id}">
    <div class="programa-vis" style="background:${fondo}"><div class="circulo">${icono(ic)}</div></div>
    <div class="programa-txt">
      <h2>${esc(p.nombre)}</h2>
      <p>${esc(p.descripcion)}</p>
      <div class="chips">${chips}</div>
      <div class="botones">
        <a class="btn" href="/contacto?tipo=inscripcion&programa=${encodeURIComponent(p.nombre)}">Quiero inscribirme</a>
        <a class="btn sec" href="/contacto?tipo=otro&programa=${encodeURIComponent(p.nombre)}">Tengo una pregunta</a>
      </div>
    </div>
  </article>`;
}).join('');
if (location.hash) document.querySelector(location.hash)?.scrollIntoView();
""")

PAGINAS["proyectos.html"] = ("Proyectos de la comunidad", "Proyectos creados por la comunidad de SancochoLab.", """
<section class="cont cabecera-pag">
  <div class="antetitulo">Hecho por la comunidad</div>
  <h1 class="titulo-grande">Lo que se cocina</h1>
  <p>Proyectos creados por jóvenes y miembros de SancochoLab. Busca por tema, nombre o territorio.</p>
  <form id="buscar" class="fila-acc" role="search" style="margin-top:24px">
    <label class="sr" for="q">Buscar proyectos</label>
    <input id="q" type="search" placeholder="Buscar por nombre o territorio" style="max-width:360px">
    <div id="temas" class="fila-acc"></div>
  </form>
</section>
<section class="seccion" style="padding-top:0"><h2 class="sr">Lista de proyectos</h2><p class="sr" id="cuantos" role="status"></p><div class="cont rejilla cargando" id="lista" data-alto="alto"></div></section>
""", """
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
""")

PAGINAS["proyecto.html"] = ("Proyecto", "Proyecto de la comunidad SancochoLab.", """
<article id="caja" class="cont cabecera-pag" aria-live="polite"><p>Cargando…</p></article>
""", """
const id = new URLSearchParams(location.search).get('id');
try {
  const { proyecto: p, medios } = await api('/publico/proyectos/' + encodeURIComponent(id));
  document.title = p.titulo + ' — SancochoLab';
  const fotos = medios.filter((m) => m.tipo === 'foto');
  const videos = medios.filter((m) => m.tipo === 'video');
  $('#caja').innerHTML = `
    <a href="/proyectos">← Todos los proyectos</a>
    <div class="antetitulo" style="margin-top:24px">${esc(p.tema)} ${p.anio ? '· ' + esc(p.anio) : ''}</div>
    <h1 class="titulo-grande">${esc(p.titulo)}</h1>
    ${p.resumen ? `<p>${esc(p.resumen)}</p>` : ''}
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:32px;margin-top:32px">
      <div>${p.portada ? `<img src="${esc(p.portada)}" alt="Portada de ${esc(p.titulo)}" style="border-radius:24px;width:100%">` : ''}</div>
      <div class="tarjeta">
        <p style="white-space:pre-line;margin-top:0">${esc(p.descripcion || '')}</p>
        ${p.territorio ? `<p><b>Territorio:</b> ${esc(p.territorio)}</p>` : ''}
        ${p.beneficiarios ? `<p><b>Beneficia a:</b> ${esc(p.beneficiarios)}</p>` : ''}
        ${p.autor ? `<p class="nota">Publicado por ${esc(p.autor)}</p>` : ''}
        ${p.enlace_externo ? `<p><a href="${esc(p.enlace_externo)}" rel="noopener" target="_blank">Ver más del proyecto →</a></p>` : ''}
      </div>
    </div>
    ${fotos.length ? `<h2 style="margin:40px 0 14px;font-size:26px;color:var(--vino)">Fotos</h2><div class="galeria">${fotos.map((f) => `<img src="${esc(f.url)}" alt="${esc(f.descripcion || 'Foto del proyecto')}" loading="lazy">`).join('')}</div>` : ''}
    ${videos.length ? `<h2 style="margin:40px 0 14px;font-size:26px;color:var(--vino)">Videos</h2><div class="galeria" style="grid-template-columns:repeat(auto-fill,minmax(340px,1fr))">${videos.map((v) => `<iframe class="video" src="${esc(v.url_video)}" title="${esc(v.descripcion || 'Video del proyecto')}" allowfullscreen loading="lazy"></iframe>`).join('')}</div>` : ''}`;
} catch (e) {
  $('#caja').innerHTML = '<h1 class="titulo-grande">Proyecto no encontrado</h1><p><a href="/proyectos">Ver todos los proyectos</a></p>';
}
""")

PAGINAS["impacto.html"] = ("Impacto y transparencia", "Cifras de impacto de SancochoLab y en qué se invierte cada peso de las ollas comunitarias.", """
<section class="cont cabecera-pag">
  <div class="antetitulo">Impacto y transparencia</div>
  <h1 class="titulo-grande">Cada olla<br>cuenta</h1>
  <p>Las cifras salen directamente del registro de cada olla. El gasto se publica solo cuando tesorería revisó y aprobó todas las facturas.</p>
</section>
<section class="seccion" style="padding-top:24px"><div class="cont kpis cargando" id="kpis" data-alto="bajo"></div></section>
<section class="seccion blanca"><div class="cont"><h2 class="titulo-grande" style="margin-bottom:32px">Ollas realizadas</h2><div id="ollas" class="cargando" data-alto="alto" style="display:grid;gap:20px"></div></div></section>
""", """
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
""")

PAGINAS["apoyanos.html"] = ("Apóyanos", "Cómo apoyar a SancochoLab: donar, ser aliado o voluntario.", """
<section class="cont cabecera-pag">
  <div class="antetitulo">Apóyanos</div>
  <h1 class="titulo-grande">Súmate<br>a la olla</h1>
  <p>Hay muchas formas de poner un ingrediente. Todas cuentan.</p>
</section>
<section class="seccion" style="padding-top:0"><div class="cont sumate">
  <div class="bloque b1" id="donar"><b>Dona</b><div><p style="margin:0 0 16px">Tu aporte se convierte en ollas comunitarias. Publicamos en qué se invierte cada peso.</p>
    <p class="nota" style="color:#fff">[Datos de la cuenta o enlace de la pasarela de donación: pendientes de la fundación.]</p>
    <a class="btn blanco" href="/contacto?tipo=donacion">Quiero donar</a></div></div>
  <div class="bloque b2" id="aliados"><b>Sé aliado</b><div><p style="margin:0 0 16px">Empresas, colectivos y organizaciones que construyen con nosotros: mercados, espacios, formación.</p>
    <a class="btn blanco" href="/contacto?tipo=alianza">Hablemos</a></div></div>
  <div class="bloque b3" id="voluntario"><b>Voluntario</b><div><p style="margin:0 0 16px;color:var(--texto)">Pon tus manos y tu tiempo en las ollas, los talleres y la comunidad.</p>
    <a class="btn" href="/contacto?tipo=voluntariado">Inscribirme</a></div></div>
</div>
<div class="cont" style="margin-top:32px"><a href="/impacto">Ver impacto y transparencia →</a></div></section>
""", "")

PAGINAS["contacto.html"] = ("Contacto", "Súmate a SancochoLab: voluntariado, inscripción a programas, donaciones y alianzas.", """
<section class="cont cabecera-pag contacto">
  <div>
    <div class="antetitulo">Contacto</div>
    <h1 class="titulo-grande">¿Cómo quieres<br>sumarte?</h1>
    <p>Toca una opción y déjanos tus datos. La coordinación te responde.</p>
    <div class="opciones" role="radiogroup" aria-label="Me interesa" id="opciones"></div>
    <div class="canales"><div class="canales-tit">¿Prefieres escribirnos directo?</div>
      <div class="canal"><span class="icono" data-i="telefono"></span>[WhatsApp de la fundación]</div>
      <div class="canal"><span class="icono" data-i="correo"></span>[Correo de la fundación]</div>
      <div class="canal"><span class="icono" data-i="instagram"></span>[Instagram de la fundación]</div>
    </div>
  </div>
  <dialog class="ventana" id="ventana" aria-labelledby="titulo-ventana">
    <header class="ventana-cab">
      <span class="icono" id="icono-ventana"></span>
      <div class="ventana-tit"><div class="form-titulo">Tus datos</div><h2 id="titulo-ventana">Ser voluntario</h2></div>
      <button type="button" class="ventana-cerrar" id="cerrar" aria-label="Cerrar" title="Cerrar"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
    </header>
  <div class="ventana-cuerpo" id="caja">
    <form id="f" class="form" novalidate>
      <label class="campo oculto" id="campo-programa">Programa
        <select name="programa" id="sel-programa"></select></label>
      <label class="campo">Tu nombre<input name="nombre" required maxlength="120" autocomplete="name"></label>
      <div class="dos">
        <label class="campo">Correo<input name="correo" type="email" required autocomplete="email"></label>
        <label class="campo">WhatsApp o teléfono (opcional)<input name="telefono" type="tel" maxlength="40" autocomplete="tel"></label>
      </div>
      <label class="campo">Mensaje<textarea name="mensaje" required maxlength="3000" id="mensaje"></textarea></label>
      <input type="hidden" name="tipo" id="tipo" value="voluntariado">
      <label class="sr">No llenar<input name="sitio_web" tabindex="-1" autocomplete="off"></label>
      <label class="acepto"><input type="checkbox" name="acepta" value="si" required> <span><span>Autorizo que la fundación use estos datos solo para responderme.</span> <a href="/privacidad" target="_blank">Cómo los cuidamos</a></span></label>
      <div id="msj"></div>
      <button class="btn">Enviar</button>

    </form>
    <div class="gracias oculto" id="gracias" role="status"></div>
  </div>
  </dialog>
</section>
""", """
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
  if (datos.tipo === 'inscripcion') datos.mensaje = `Programa: ${datos.programa}\n${datos.mensaje}`;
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
""")

PAGINAS["agenda.html"] = ("Agenda", "Agenda de SancochoLab: próximas ollas comunitarias, talleres y encuentros, y lo que hemos vivido en comunidad.", """
<section class="cont cabecera-pag">
  <div class="antetitulo">Agenda</div>
  <h1 class="titulo-grande">Lo que se cocina<br>en comunidad</h1>
  <p>Próximas ollas, talleres y encuentros, y todo lo que hemos vivido juntos.</p>
</section>
<section class="cont agenda-sec" aria-labelledby="t-viene">
  <h2 class="agenda-tit" id="t-viene">Lo que viene</h2>
  <div class="eventos cargando" id="viene" data-alto="medio"></div>
</section>
<section class="cont agenda-sec" aria-labelledby="t-paso" style="padding-bottom:64px">
  <div class="agenda-cab"><h2 class="agenda-tit" id="t-paso">Lo que ha pasado</h2>
    <div class="filtros" id="filtros" role="group" aria-label="Filtrar">
      <button type="button" data-f="todo" aria-pressed="true">Todo</button>
      <button type="button" data-f="evento" aria-pressed="false">Eventos</button>
      <button type="button" data-f="noticia" aria-pressed="false">Noticias</button>
      <button type="button" data-f="olla" aria-pressed="false">Ollas</button>
    </div></div>
  <ol class="linea cargando" id="paso" data-alto="alto"></ol>
</section>
""", """
const d = await api('/publico/agenda');
$$('.cargando').forEach((e) => e.classList.remove('cargando'));
let filtro = 'todo';
const en = () => document.documentElement.lang === 'en';
const loc = () => (en() ? 'en-US' : 'es-CO');
const f = (s) => new Date(s + ':00-05:00');
const fmt = (s, o) => new Intl.DateTimeFormat(loc(), { timeZone: 'America/Bogota', ...o }).format(f(s));
const hora = (s) => fmt(s, { hour: 'numeric', minute: '2-digit' });
const tit = (p) => (en() && p.titulo_en) || p.titulo;
const res = (p) => (en() && p.resumen_en) || p.resumen || '';
const T = (es, ing) => (en() ? ing : es);
const diaMes = (s) => (en() ? '' : fmt(s, { day: 'numeric' }) + ' ') + fmt(s, { month: 'short' }).replace('.', '') + (en() ? ' ' + fmt(s, { day: 'numeric' }) : '');
function cuando(p) {
  const mismo = p.fecha_fin && p.fecha_fin.slice(0, 10) === p.fecha_inicio.slice(0, 10);
  const dia = fmt(p.fecha_inicio, { weekday: 'long', day: 'numeric', month: 'long' });
  if (!p.fecha_fin) return `${dia} · ${hora(p.fecha_inicio)}`;
  return mismo ? `${dia} · ${hora(p.fecha_inicio)} – ${hora(p.fecha_fin)}` : `${dia} – ${fmt(p.fecha_fin, { day: 'numeric', month: 'long' })}`;
}
function viene() {
  $('#viene').innerHTML = d.proximos.map((p) => {
    const wa = encodeURIComponent(`${tit(p)} — ${cuando(p)}${p.lugar ? ' · ' + p.lugar : ''}\\n${location.origin}/agenda#e${p.id}`);
    return `<article class="evento" id="e${p.id}" data-sin-traducir>
      <div class="ev-fecha"><b>${fmt(p.fecha_inicio, { day: 'numeric' })}</b><span>${fmt(p.fecha_inicio, { month: 'short' }).replace('.', '')}</span></div>
      <div class="ev-txt">
        <h3>${esc(tit(p))}</h3>
        <p class="ev-meta">${icono('calendario')}<span>${esc(cuando(p))}</span></p>
        ${p.lugar ? `<p class="ev-meta">${icono('ubicacion')}<span>${esc(p.lugar)}</span></p>` : ''}
        ${res(p) ? `<p class="ev-res">${esc(res(p))}</p>` : ''}
        <div class="ev-acc">
          <a class="btn peq" href="/contacto?tipo=voluntariado&evento=${encodeURIComponent(tit(p))}">${T('Me apunto', 'Count me in')}</a>
          <a class="btn sec peq" href="/api/publico/agenda/${p.id}/calendario" download>${icono('calendario')} ${T('Calendario', 'Calendar')}</a>
          <a class="btn sec peq" href="https://wa.me/?text=${wa}" target="_blank" rel="noopener">${T('Compartir', 'Share')}</a>
        </div>
      </div>
    </article>`;
  }).join('') || `<div class="vacio" data-sin-traducir>${T('Pronto anunciamos la próxima olla. ¡Síguenos para enterarte!', 'We will announce the next community kitchen soon. Follow us to hear about it!')}</div>`;
}
const ETQ = { evento: ['Evento', 'Event'], noticia: ['Noticia', 'News'], olla: ['Olla realizada', 'Kitchen held'] };
function paso() {
  const items = d.pasado.filter((p) => filtro === 'todo' || p.tipo === filtro);
  $('#paso').innerHTML = items.map((p) => {
    const extra = p.tipo === 'olla'
      ? T(`Se sirvieron ${p.platos || 0} platos con ${p.voluntarios || 0} manos voluntarias.`, `${p.platos || 0} meals served with ${p.voluntarios || 0} volunteer hands.`)
      : res(p);
    return `<li class="hito h-${p.tipo}" data-sin-traducir>
      <time class="hito-fecha" datetime="${p.fecha_inicio}">${diaMes(p.fecha_inicio)}<small>${fmt(p.fecha_inicio, { year: 'numeric' })}</small></time>
      <div class="hito-caja">
        ${p.foto ? `<img src="${p.foto}" alt="" loading="lazy">` : ''}
        <div><span class="etq">${ETQ[p.tipo][en() ? 1 : 0]}</span>
        <h3>${esc(tit(p))}</h3>
        ${p.lugar ? `<p class="ev-meta">${icono('ubicacion')}<span>${esc(p.lugar)}</span></p>` : ''}
        ${extra ? `<p class="ev-res">${esc(extra)}</p>` : ''}</div>
      </div></li>`;
  }).join('') || `<div class="vacio" data-sin-traducir>${T('Aún no hay nada aquí.', 'Nothing here yet.')}</div>`;
}
$$('#filtros button').forEach((b) => b.addEventListener('click', () => {
  filtro = b.dataset.f;
  $$('#filtros button').forEach((x) => x.setAttribute('aria-pressed', x === b));
  paso();
}));
const pintar = () => { viene(); paso(); };
pintar();
new MutationObserver(pintar).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
if (location.hash) document.querySelector(location.hash)?.scrollIntoView({ block: 'center' });
""")

PAGINAS["privacidad.html"] = ("Privacidad y datos personales", "Qué datos recoge SancochoLab, para qué los usa y cómo pedir que se corrijan o se borren.", """
<section class="cont cabecera-pag">
  <div class="antetitulo">Privacidad</div>
  <h1 class="titulo-grande">Cuidamos<br>tus datos</h1>
  <p>Qué datos te pedimos, para qué los usamos y cómo puedes pedir que los borremos.</p>
</section>
<section class="seccion blanca"><div class="cont legal" data-sin-traducir>
  <div class="solo-es">
    <p class="msj info">Borrador: la fundación debe revisarlo con un abogado y completar los datos entre corchetes antes de publicar el sitio definitivo.</p>
    <h2>En resumen</h2>
    <ul><li>Solo pedimos lo necesario para responderte.</li><li>No vendemos ni compartimos tus datos con fines comerciales.</li><li>No usamos cookies de publicidad ni de seguimiento.</li><li>Puedes pedir que corrijamos o borremos tus datos cuando quieras.</li></ul>
    <h2>Quién responde por tus datos</h2>
    <p>Fundación SancochoLab, NIT [pendiente], [dirección], Colombia. Correo: [correo de la fundación].</p>
    <h2>Qué datos recogemos y para qué</h2>
    <ul>
      <li><b>Formulario de contacto:</b> nombre, correo, teléfono (si lo escribes) y tu mensaje. Los usamos solo para responderte e inscribirte en lo que pidas. Solo los ven coordinación y administración.</li>
      <li><b>Área de miembros:</b> nombre, correo, rol y lo que cada persona sube (proyectos, facturas, fotos).</li>
      <li><b>Fotos y videos:</b> se publican solo con autorización de quienes aparecen. Si son menores de edad, la autorización la da su madre, padre o acudiente.</li>
      <li><b>Asistente «Pregúntale a la olla»:</b> no guardamos tus preguntas. Si la inteligencia artificial está activa, la pregunta se envía a Google para generar la respuesta; no escribas datos personales allí.</li>
    </ul>
    <h2>Cookies y memoria del navegador</h2>
    <p>Usamos una sola cookie, y solo si entras al área de miembros, para mantener tu sesión. Tu navegador también recuerda el idioma que elegiste. Nada más.</p>
    <h2>Dónde se guardan</h2>
    <p>En los servidores de Cloudflare, que pueden estar fuera de Colombia, con conexión cifrada y acceso por roles.</p>
    <h2>Tus derechos</h2>
    <p>La Ley 1581 de 2012 te permite conocer, actualizar, corregir y pedir que borremos tus datos, retirar tu autorización y presentar quejas ante la Superintendencia de Industria y Comercio.</p>
    <p>Para ejercerlos, <a href="/contacto?tipo=otro">escríbenos</a>. Respondemos las consultas en máximo 10 días hábiles y los reclamos en máximo 15 días hábiles.</p>
    <p class="nota">Versión del 24 de diciembre de 2026.</p>
  </div>
  <div class="solo-en" lang="en">
    <p class="msj info">Draft: the foundation must review it with a lawyer and fill in the details in brackets before the final site goes live.</p>
    <h2>In short</h2>
    <ul><li>We only ask for what we need to reply to you.</li><li>We do not sell your data or share it for commercial purposes.</li><li>We use no advertising or tracking cookies.</li><li>You can ask us to correct or delete your data at any time.</li></ul>
    <h2>Who is responsible for your data</h2>
    <p>Fundación SancochoLab, tax ID (NIT) [pending], [address], Colombia. Email: [foundation email].</p>
    <h2>What we collect and why</h2>
    <ul>
      <li><b>Contact form:</b> name, email, phone (if you give it) and your message. We use them only to reply and to sign you up for what you ask. Only our coordination and administration teams see them.</li>
      <li><b>Members area:</b> name, email, role and whatever each person uploads (projects, invoices, photos).</li>
      <li><b>Photos and videos:</b> published only with the permission of the people in them. For minors, a parent or guardian gives permission.</li>
      <li><b>“Ask the pot” assistant:</b> we do not store your questions. If artificial intelligence is on, the question is sent to Google to generate the answer, so please do not write personal data there.</li>
    </ul>
    <h2>Cookies and browser memory</h2>
    <p>We use a single cookie, only if you sign in to the members area, to keep your session open. Your browser also remembers the language you chose. Nothing else.</p>
    <h2>Where it is stored</h2>
    <p>On Cloudflare servers, which may be outside Colombia, with encrypted connections and role-based access.</p>
    <h2>Your rights</h2>
    <p>Colombian Law 1581 of 2012 lets you access, update, correct and request deletion of your data, withdraw your consent, and file complaints with the Superintendence of Industry and Commerce.</p>
    <p>To exercise these rights, <a href="/contacto?tipo=otro">write to us</a>. We answer queries within 10 business days and claims within 15 business days.</p>
    <p class="nota">Version of December 24, 2026.</p>
  </div>
</div></section>
""", "")

PAGINAS["404.html"] = ("Página no encontrada", "Esta página no existe en SancochoLab.", """
<section class="cont cabecera-pag no-existe">
  <div class="antetitulo">Error 404</div>
  <h1 class="titulo-grande">Esta olla<br>está vacía</h1>
  <p>La página que buscas no existe o cambió de lugar. Prueba con una de estas:</p>
  <div class="botones" style="margin-top:24px"><a class="btn" href="/">Ir al inicio</a><a class="btn sec" href="/programas">Ver los programas</a><a class="btn sec" href="/contacto">Escríbenos</a></div>
</section>
""", "")

for nombre, (titulo, desc, cuerpo, js) in PAGINAS.items():
    with open(os.path.join(RAIZ, nombre), "w") as f:
        f.write(CABEZA.format(titulo=titulo, desc=desc, cuerpo=cuerpo.strip(), js=js.strip()))
    print("ok", nombre)


# Los scripts en línea pasan a archivos propios (requisito de la política de seguridad CSP)
import sys as _sys, os as _os
_sys.path.insert(0, _os.path.dirname(_os.path.abspath(__file__)))
import extraer_scripts
print('scripts extraídos:', extraer_scripts.todo())
import subprocess as _sp
_sp.run(['node', _os.path.join(_os.path.dirname(_os.path.abspath(__file__)), 'armar.mjs')], check=True)
