// Piezas comunes del sitio público: iconos, encabezado y pie.
// scripts/armar.mjs las escribe dentro de cada página, para que se vean de inmediato y sin saltos.
// ---------- Iconos (trazo, heredan el color del texto) ----------
const RUTAS = {
  olla: '<path d="M4 10h16v6a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z"/><path d="M2 10h20"/><path d="M9 6.5c0-1 1-1.5 1-2.5M13 6.5c0-1 1-1.5 1-2.5"/>',
  corazon: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
  brote: '<path d="M12 21v-9"/><path d="M12 12c0-4 3-7 8-7 0 4-3 7-8 7z"/><path d="M12 14c0-3-2.5-5.5-7-5.5 0 3 2.5 5.5 7 5.5z"/>',
  idea: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0 0 12 3z"/>',
  libro: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5"/><path d="M8 7h7M8 11h5"/>',
  alianza: '<path d="M8 13l3 3a1.5 1.5 0 0 0 2-2"/><path d="M11 10l3.5 3.5a1.5 1.5 0 0 0 2-2L12 7l-3 3a1.5 1.5 0 0 1-2-2l3-3h3l5 5"/><path d="M2 8l4-4 3 3M22 8l-3 3"/>',
  moneda: '<circle cx="12" cy="12" r="9"/><path d="M14.5 9.5c-.4-.9-1.4-1.5-2.5-1.5-1.5 0-2.5.8-2.5 2s1 1.6 2.5 2 2.5.8 2.5 2-1 2-2.5 2c-1.1 0-2.1-.6-2.5-1.5M12 6.5v11"/>',
  mensaje: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/>',
  telefono: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>',
  correo: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  instagram: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.5 6.5h.01"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  ubicacion: '<path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
  megafono: '<path d="M3 11v2a1 1 0 0 0 1 1h3l6 4V6L7 10H4a1 1 0 0 0-1 1z"/><path d="M17 9a4 4 0 0 1 0 6"/>',
  calendario: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  puntero: '<path d="M9 11V5a2 2 0 0 1 4 0v5"/><path d="M13 10V9a2 2 0 0 1 4 0v2"/><path d="M17 11a2 2 0 0 1 4 0v3a7 7 0 0 1-7 7h-1a7 7 0 0 1-5.6-2.8L4.2 15a1.8 1.8 0 0 1 2.8-2.2L9 15"/>',
  lapiz: '<path d="M4 20h4L19 9l-4-4L4 16v4z"/><path d="m14 6 4 4"/>',
  casa: '<path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/>',
  foto: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/>',
  grafica: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  usuario: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  descargar: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
  flecha: '<path d="m9 6 6 6-6 6"/>',
  personas: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6.5 6.5 0 0 1 3.5 6"/>',
};
export const icono = (n, extra = '') => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" ${extra}>${RUTAS[n] || RUTAS.olla}</svg>`;

const MENU = [
  ['/nosotros', 'Nosotros'],
  ['/programas', 'Programas'],
  ['/proyectos', 'Proyectos'],
  ['/agenda', 'Agenda'],
  ['/impacto', 'Impacto'],
  ['/contacto', 'Contacto'],
];

export const encabezado = (aqui) => `<a class="saltar" href="#principal">Saltar al contenido</a>
<header class="enc">
  <div class="aviso-demo"><span class="largo">Sitio de demostración — los datos marcados [DEMO] son ficticios.</span><span class="corto">Sitio de demostración</span></div>
  <div class="cont">
    <a class="logo" href="/"><div class="sello" aria-hidden="true">SCL</div><span>SancochoLab</span></a>
    <button class="boton-menu" type="button" aria-label="Abrir menú" aria-expanded="false" aria-controls="cajon">
      <svg class="i-abrir" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>
      <svg class="i-cerrar" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>
    </button>
    <div class="cajon" id="cajon">
      <nav class="menu" aria-label="Menú principal">
        ${MENU.map(([u, t]) => `<a href="${u}"${aqui === u || (aqui === '/proyecto' && u === '/proyectos') ? ' aria-current="page"' : ''}>${t}</a>`).join('')}
      </nav>
      <div class="acciones">
        <a class="miembros" href="/entrar">Miembros</a>
        <a class="sesion oculto" href="/app/" title="Ir a mi panel"><span class="avatar"></span><span class="sesion-txt"><small>Mi panel</small><b></b></span></a>
        <a class="btn rojo" href="/apoyanos">Apóyanos</a>
      </div>
    </div>
    <div class="idioma" role="group" aria-label="Idioma / Language" data-sin-traducir>
      <button type="button" data-idioma="es" aria-pressed="true" lang="es" title="Español">ES</button>
      <button type="button" data-idioma="en" aria-pressed="false" lang="en" title="English">EN</button>
    </div>
  </div>
</header>
<noscript><p class="cont aviso-falla">Este sitio necesita JavaScript para mostrar proyectos, agenda y formularios. Actívalo en tu navegador.</p></noscript>`;

export const pie = (anio) => `<footer class="pie">
  <div class="cont cols">
    <div><strong>Contacto</strong><a href="/contacto">Escríbenos</a><br><span>[correo de la fundación]</span></div>
    <div><strong>Síguenos</strong><span>[Instagram · YouTube · Facebook]</span></div>
    <div><strong>La fundación</strong><a href="/nosotros">Nosotros</a> · <a href="/impacto">Impacto y transparencia</a> · <a href="/entrar">Área de miembros</a></div>
    <div class="pie-app"><strong>La app</strong><span>Lleva SancochoLab en tu celular.</span>
      <button class="pie-instalar" type="button">${icono('descargar')} <span>Instalar la app</span></button>
      <small class="pie-ayuda oculto" role="status"></small></div>
  </div>
  <div class="cont pie-legal"><span>© ${anio} Fundación SancochoLab</span><span>[NIT de la fundación]</span><a href="/privacidad">Privacidad y datos personales</a><a href="/contacto?tipo=otro">Reportar un problema</a></div>
  <div class="marca" aria-hidden="true">SancochoLab</div>
</footer>`;
