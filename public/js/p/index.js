// Script de la página /index.html (generado por scripts/extraer_scripts.py)
  import { api, esc, numero, montarSitio, tarjetaProyecto, icono, animarCifras, $ } from '/js/comun.js';
  montarSitio();
  try {
    const d = await api('/publico/inicio');
    const c = d.cifras;
    $('#cifras').innerHTML = [
      ['olla', c.platos_servidos, `platos servidos en ${numero(c.ollas_realizadas)} ollas comunitarias`],
      ['corazon', c.manos_voluntarias, 'manos voluntarias que pusieron su tiempo'],
      ['brote', c.proyectos_publicados, 'proyectos creados por la comunidad'],
    ].map(([ic, n, t]) => `<div class="dato"><div class="icono">${icono(ic)}</div><b data-cifra="${Number(n) || 0}">0</b><span>${t}</span></div>`).join('');
    animarCifras($('#cifras'));
    $('#receta').innerHTML = d.programas.map((p, i) => `
      <a class="fila-receta" href="/programas.html#p${p.id}">
        <span class="num">${String(i + 1).padStart(2, '0')}</span>
        <span class="nom">${esc(p.nombre)}</span>
        <span class="meta">${esc(p.meta || '')}</span>
        <span class="flecha" aria-hidden="true">→</span>
      </a>`).join('');
    $('#proyectos').innerHTML = d.proyectos.slice(0, 4).map(tarjetaProyecto).join('') || '<p class="cont">Pronto verás aquí los proyectos de la comunidad.</p>';
  } catch (e) {
    console.error(e);
  }
