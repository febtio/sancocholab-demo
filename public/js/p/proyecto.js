// Script de la página /proyecto.html (generado por scripts/extraer_scripts.py)
import { api, esc, numero, pesos, fecha, montarSitio, tarjetaProyecto, mensaje, revisarFormulario, icono, $, $$ } from '/js/comun.js';
montarSitio();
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
