// Script de la página /agenda.html (generado por scripts/extraer_scripts.py)
import { api, esc, numero, pesos, fecha, montarSitio, tarjetaProyecto, mensaje, revisarFormulario, icono, $, $$ } from '/js/comun.js';
montarSitio();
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
    const wa = encodeURIComponent(`${tit(p)} — ${cuando(p)}${p.lugar ? ' · ' + p.lugar : ''}\n${location.origin}/agenda#e${p.id}`);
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
