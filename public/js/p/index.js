// Script de la página /index.html (generado por scripts/extraer_scripts.py)
  import { api, esc, numero, montarSitio, tarjetaProyecto, icono, animarCifras, $, $$ } from '/js/comun.js';
  montarSitio();
  try {
    const d = await api('/publico/inicio');
    if (d.proximo) {
      const px = $('#proximo'), p = d.proximo;
      const pintarProx = () => {
        const en = document.documentElement.lang === 'en';
        const fch = new Intl.DateTimeFormat(en ? 'en-US' : 'es-CO', { timeZone: 'America/Bogota', weekday: 'short', day: 'numeric', month: 'short' }).format(new Date(p.fecha_inicio + ':00-05:00'));
        px.innerHTML = `<span class="px-ico">${icono('calendario')}</span><span class="px-txt"><small>${en ? 'Next event' : 'Próximo evento'}</small><b>${esc((en && p.titulo_en) || p.titulo)}</b></span><span class="px-fecha">${esc(fch)}</span><span class="px-ir">${en ? 'See agenda' : 'Ver agenda'} →</span>`;
      };
      px.href = '/agenda#e' + p.id; px.setAttribute('data-sin-traducir', '');
      pintarProx(); px.classList.remove('oculto');
      new MutationObserver(pintarProx).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    }
    $$('.cargando').forEach((e) => e.classList.remove('cargando'));
    const c = d.cifras;
    $('#cifras').innerHTML = [
      ['olla', c.platos_servidos, `platos servidos en ${numero(c.ollas_realizadas)} ollas comunitarias`],
      ['corazon', c.manos_voluntarias, 'manos voluntarias que pusieron su tiempo'],
      ['brote', c.proyectos_publicados, 'proyectos creados por la comunidad'],
    ].map(([ic, n, t]) => `<div class="dato"><div class="icono">${icono(ic)}</div><b data-cifra="${Number(n) || 0}">${numero(n || 0)}</b><span>${t}</span></div>`).join('');
    animarCifras($('#cifras'));
    $('#receta').innerHTML = d.programas.map((p, i) => `
      <a class="fila-receta" href="/programas#p${p.id}">
        <span class="num">${String(i + 1).padStart(2, '0')}</span>
        <span class="nom">${esc(p.nombre)}</span>
        <span class="meta">${esc(p.meta || '')}</span>
        <span class="flecha" aria-hidden="true">→</span>
      </a>`).join('');
    $('#proyectos').innerHTML = d.proyectos.slice(0, 4).map(tarjetaProyecto).join('') || '<p class="cont">Pronto verás aquí los proyectos de la comunidad.</p>';
  } catch (e) {
    Promise.reject(e); // muestra el aviso con el botón Reintentar
  }
