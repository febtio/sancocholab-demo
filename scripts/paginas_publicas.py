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
<meta property="og:title" content="{titulo} — SancochoLab">
<meta property="og:description" content="{desc}">
<link rel="icon" href="/img/favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Oswald:wght@400;500;600;700&family=Inter:wght@400;500;600&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/css/estilo.css">
</head>
<body>
<main>
{cuerpo}
</main>
<script type="module">
import {{ api, esc, numero, pesos, fecha, montarSitio, tarjetaProyecto, mensaje, $, $$ }} from '/js/comun.js';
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
      <p><a href="/programas.html">Conoce los programas →</a></p></div>
    <div><h2 style="font-size:26px;color:var(--vino);text-transform:uppercase">Equipo y aliados</h2>
      <p class="nota">[Fotos y nombres del equipo y logos de aliados: pendientes.]</p></div>
  </div>
</section>
""", "")

PAGINAS["programas.html"] = ("Programas", "Programas de SancochoLab: ollas comunitarias, Sancochando ideas, voluntariado y formación.", """
<section class="cont cabecera-pag">
  <div class="antetitulo">Participa</div>
  <h1 class="titulo-grande">Programas</h1>
  <p>Todos nuestros programas son gratuitos. Elige uno e inscríbete: la coordinación te contacta.</p>
</section>
<section class="seccion blanca" style="padding-top:48px"><div class="cont rejilla" id="lista" style="grid-template-columns:repeat(auto-fill,minmax(300px,1fr))"></div></section>
""", """
const d = await api('/publico/programas');
$('#lista').innerHTML = d.programas.map((p, i) => `
  <article class="tarjeta" id="p${p.id}" style="display:flex;flex-direction:column;gap:14px">
    <span style="font:500 18px var(--titular);color:var(--rojo)">${String(i + 1).padStart(2, '0')}</span>
    <h2 style="font-size:24px;text-transform:uppercase;color:var(--vino)">${esc(p.nombre)}</h2>
    <p style="margin:0;flex:1">${esc(p.descripcion)}</p>
    <p class="nota" style="margin:0">${esc([p.costo, p.meta].filter(Boolean).join(' · '))}</p>
    <a class="btn" href="/contacto.html?tipo=inscripcion&programa=${encodeURIComponent(p.nombre)}">Inscribirme</a>
  </article>`).join('');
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
<section class="seccion" style="padding-top:0"><div class="cont rejilla" id="lista" aria-live="polite"></div></section>
""", """
let tema = '';
async function cargar() {
  const p = new URLSearchParams();
  if (tema) p.set('tema', tema);
  const q = $('#q').value.trim();
  if (q) p.set('q', q);
  const d = await api('/publico/proyectos?' + p);
  $('#temas').innerHTML = ['', ...d.temas].map((t) =>
    `<button type="button" class="btn peq ${t === tema ? '' : 'sec'}" data-t="${esc(t)}">${esc(t || 'Todos')}</button>`).join('');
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
    <a href="/proyectos.html">← Todos los proyectos</a>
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
  $('#caja').innerHTML = '<h1 class="titulo-grande">Proyecto no encontrado</h1><p><a href="/proyectos.html">Ver todos los proyectos</a></p>';
}
""")

PAGINAS["impacto.html"] = ("Impacto y transparencia", "Cifras de impacto de SancochoLab y en qué se invierte cada peso de las ollas comunitarias.", """
<section class="cont cabecera-pag">
  <div class="antetitulo">Impacto y transparencia</div>
  <h1 class="titulo-grande">Cada olla<br>cuenta</h1>
  <p>Las cifras salen directamente del registro de cada olla. El gasto se publica solo cuando tesorería revisó y aprobó todas las facturas.</p>
</section>
<section class="seccion" style="padding-top:24px"><div class="cont kpis" id="kpis"></div></section>
<section class="seccion blanca"><div class="cont"><h2 class="titulo-grande" style="margin-bottom:32px">Ollas realizadas</h2><div id="ollas" style="display:grid;gap:20px"></div></div></section>
""", """
const d = await api('/publico/impacto');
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
    <a class="btn blanco" href="/contacto.html?tipo=donacion">Quiero donar</a></div></div>
  <div class="bloque b2" id="aliados"><b>Sé aliado</b><div><p style="margin:0 0 16px">Empresas, colectivos y organizaciones que construyen con nosotros: mercados, espacios, formación.</p>
    <a class="btn blanco" href="/contacto.html?tipo=alianza">Hablemos</a></div></div>
  <div class="bloque b3" id="voluntario"><b>Voluntario</b><div><p style="margin:0 0 16px;color:var(--texto)">Pon tus manos y tu tiempo en las ollas, los talleres y la comunidad.</p>
    <a class="btn" href="/contacto.html?tipo=voluntariado">Inscribirme</a></div></div>
</div>
<div class="cont" style="margin-top:32px"><a href="/impacto.html">Ver impacto y transparencia →</a></div></section>
""", "")

PAGINAS["contacto.html"] = ("Contacto", "Escríbele a SancochoLab: voluntariado, donaciones, alianzas e inscripciones.", """
<section class="cont cabecera-pag" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:48px;align-items:start">
  <div><div class="antetitulo">Contacto</div><h1 class="titulo-grande">Hablemos</h1>
    <p>Cuéntanos qué te interesa y la coordinación te responde.</p>
    <p class="nota">[WhatsApp, correo y redes de la fundación: pendientes.]</p></div>
  <form id="f" class="tarjeta form" novalidate>
    <label class="campo">Tu nombre<input name="nombre" required maxlength="120" autocomplete="name"></label>
    <div class="dos">
      <label class="campo">Correo<input name="correo" type="email" required autocomplete="email"></label>
      <label class="campo">Teléfono (opcional)<input name="telefono" type="tel" autocomplete="tel"></label>
    </div>
    <label class="campo">Me interesa
      <select name="tipo"><option value="voluntariado">Ser voluntario</option><option value="inscripcion">Inscribirme en un programa</option>
      <option value="donacion">Donar</option><option value="alianza">Ser aliado</option><option value="otro">Otro</option></select></label>
    <label class="campo">Mensaje<textarea name="mensaje" required maxlength="3000"></textarea></label>
    <label class="sr">No llenar<input name="sitio_web" tabindex="-1" autocomplete="off"></label>
    <div id="msj"></div>
    <button class="btn">Enviar</button>
  </form>
</section>
""", """
const p = new URLSearchParams(location.search);
if (p.get('tipo')) $('[name=tipo]').value = p.get('tipo');
if (p.get('programa')) $('[name=mensaje]').value = 'Quiero inscribirme en: ' + p.get('programa');
$('#f').addEventListener('submit', async (e) => {
  e.preventDefault();
  const datos = Object.fromEntries(new FormData(e.target));
  const b = e.target.querySelector('button'); b.disabled = true;
  try {
    const r = await api('/publico/contacto', { metodo: 'POST', datos });
    mensaje($('#msj'), r.mensaje); e.target.reset();
  } catch (err) { mensaje($('#msj'), err.message, 'error'); }
  b.disabled = false;
});
""")

for nombre, (titulo, desc, cuerpo, js) in PAGINAS.items():
    with open(os.path.join(RAIZ, nombre), "w") as f:
        f.write(CABEZA.format(titulo=titulo, desc=desc, cuerpo=cuerpo.strip(), js=js.strip()))
    print("ok", nombre)
