// Utilidades compartidas del sitio público y del panel.
import { iniciarIdioma, selectorIdioma, conectarSelector, idioma } from '/js/i18n.js';
export const esc = (v) =>
  String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];

export async function api(ruta, { metodo = 'GET', datos, form } = {}) {
  const op = { method: metodo, headers: {}, credentials: 'same-origin' };
  if (form) op.body = form;
  else if (datos !== undefined) { op.body = JSON.stringify(datos); op.headers['content-type'] = 'application/json'; }
  const r = await fetch('/api' + ruta, op);
  const tipo = r.headers.get('content-type') || '';
  const cuerpo = tipo.includes('json') ? await r.json() : await r.text();
  if (!r.ok) {
    const e = new Error((cuerpo && cuerpo.error) || 'Error de conexión.');
    e.estado = r.status;
    if (r.status === 401 && location.pathname.startsWith('/app/') && ruta !== '/auth/yo') {
      location.href = '/entrar.html?expiro=1&volver=' + encodeURIComponent(location.pathname + location.search);
    }
    throw e;
  }
  return cuerpo;
}

export const pesos = (n) => (n === null || n === undefined ? '—' : '$' + Math.round(n).toLocaleString('es-CO'));
export const fecha = (f) => {
  if (!f) return '—';
  const d = new Date(f.length === 10 ? f + 'T12:00:00' : f.replace(' ', 'T') + 'Z');
  return d.toLocaleDateString('es-CO', { day: 'numeric', month: 'short', year: 'numeric' });
};
export const numero = (n) => (n === null || n === undefined ? '—' : Number(n).toLocaleString('es-CO'));

export function mensaje(el, texto, tipo = 'ok') {
  el.innerHTML = texto ? `<div class="msj ${tipo}" role="${tipo === 'error' ? 'alert' : 'status'}">${esc(texto)}</div>` : '';
}

// Comprime una foto en el navegador antes de subirla (máx. 1600 px de lado, ~0,3–0,5 MB)
export async function comprimirImagen(archivo, maxLado = 1600, calidad = 0.8) {
  if (!archivo || !/^image\/(jpeg|png|webp|heic|heif)$/i.test(archivo.type)) return archivo;
  const bmp = await createImageBitmap(archivo).catch(() => null);
  if (!bmp) return archivo;
  const k = Math.min(1, maxLado / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.round(bmp.width * k);
  c.height = Math.round(bmp.height * k);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  const blob = await new Promise((res) => c.toBlob(res, 'image/webp', calidad));
  if (!blob) return archivo;
  const nombre = (archivo.name || 'foto').replace(/\.[^.]+$/, '') + '.webp';
  return new File([blob], nombre, { type: 'image/webp' });
}

export const kb = (b) => (b > 1e6 ? (b / 1e6).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1e3)) + ' KB');

// ---------- Encabezado, pie y asistente del sitio público ----------
const MENU = [
  ['/nosotros.html', 'Nosotros'],
  ['/programas.html', 'Programas'],
  ['/proyectos.html', 'Proyectos'],
  ['/agenda.html', 'Agenda'],
  ['/impacto.html', 'Impacto'],
  ['/contacto.html', 'Contacto'],
];

export function montarSitio() {
  const aqui = location.pathname.replace(/\.html$/, '').replace(/\/index$/, '/');
  const enc = document.createElement('header');
  enc.className = 'enc';
  enc.innerHTML = `
    <div class="aviso-demo"><span class="largo">Sitio de demostración — los datos marcados [DEMO] son ficticios.</span><span class="corto">Sitio de demostración</span></div>
    <div class="cont">
      <a class="logo" href="/"><div class="sello" aria-hidden="true">SCL</div><span>SancochoLab</span></a>
      <button class="boton-menu" aria-label="Abrir menú" aria-expanded="false">
        <svg class="i-abrir" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>
        <svg class="i-cerrar" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>
      </button>
      <div class="cajon" id="cajon">
      <nav class="menu" aria-label="Menú principal">
        ${MENU.map(([u, t]) => `<a href="${u}"${aqui === u.replace(/\.html$/, '') || (aqui === '/proyecto' && u === '/proyectos.html') ? ' aria-current="page"' : ''}>${t}</a>`).join('')}
      </nav>
      <div class="acciones">
        <a class="miembros" href="/entrar.html">Miembros</a>
        <a class="sesion oculto" href="/app/" title="Ir a mi panel"><span class="avatar"></span><span class="sesion-txt"><small>Mi panel</small><b></b></span></a>
        <a class="btn rojo" href="/apoyanos.html">Apóyanos</a>
      </div>
      </div>
      ${selectorIdioma()}
    </div>`;
  document.body.prepend(enc);
  const bm = enc.querySelector('.boton-menu');
  const abrir = (si) => {
    enc.classList.toggle('abierto', si);
    document.body.classList.toggle('sin-scroll', si);
    bm.setAttribute('aria-expanded', si);
    if (si) enc.style.setProperty('--alto-enc', enc.getBoundingClientRect().bottom + 'px');
  };
  bm.setAttribute('aria-controls', 'cajon');
  bm.addEventListener('click', () => abrir(!enc.classList.contains('abierto')));
  enc.querySelectorAll('.cajon a').forEach((a) => a.addEventListener('click', () => abrir(false)));
  addEventListener('keydown', (e) => { if (e.key === 'Escape') abrir(false); });
  addEventListener('resize', () => { if (innerWidth > 900) abrir(false); });
  addEventListener('scroll', () => enc.classList.toggle('con-borde', scrollY > 10), { passive: true });

  const pie = document.createElement('footer');
  pie.className = 'pie';
  pie.innerHTML = `
    <div class="cont cols">
      <div><strong>Contacto</strong><a href="/contacto.html">Escríbenos</a><br><span>[correo de la fundación]</span></div>
      <div><strong>Síguenos</strong><span>[Instagram · YouTube · Facebook]</span></div>
      <div><strong>La fundación</strong><a href="/nosotros.html">Nosotros</a> · <a href="/impacto.html">Impacto y transparencia</a> · <a href="/entrar.html">Área de miembros</a></div>
      <div class="pie-app"><strong>La app</strong><span>Lleva SancochoLab en tu celular.</span>
        <button class="pie-instalar" type="button">${icono('descargar')} <span>Instalar la app</span></button>
        <small class="pie-ayuda oculto"></small></div>
    </div>
    <div class="marca" aria-hidden="true">SancochoLab</div>`;
  document.body.append(pie);
  prepararApp(pie.querySelector('.pie-instalar'), pie.querySelector('.pie-ayuda'));
  if (matchMedia('(display-mode: standalone)').matches || navigator.standalone) pie.querySelector('.pie-app').remove();
  montarAsistente();
  conectarSelector(enc);
  mostrarSesion(enc);
  iniciarIdioma();
}

function montarAsistente() {
  const btn = document.createElement('button');
  btn.className = 'btn asistente-btn';
  btn.innerHTML = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/></svg> Pregúntale a la olla`;
  const caja = document.createElement('section');
  caja.className = 'asistente oculto';
  caja.setAttribute('aria-label', 'Asistente Pregúntale a la olla');
  caja.innerHTML = `
    <header>Pregúntale a la olla <button aria-label="Cerrar asistente">×</button></header>
    <div class="hilo" aria-live="polite"><div class="burbuja">¡Hola! ¿Qué quieres saber? Puedo ayudarte a inscribirte, encontrar proyectos o apoyar a la fundación.</div></div>
    <form><label class="sr" for="preg">Tu pregunta</label><input id="preg" maxlength="400" placeholder="Escribe tu pregunta…" autocomplete="off" required>
    <button class="btn peq" aria-label="Enviar">→</button></form>`;
  // Fondo oscuro (solo se ve en celular): bloquea la página mientras el chat está abierto
  const fondo = document.createElement('div');
  fondo.className = 'asistente-fondo';
  document.body.append(fondo, btn, caja);
  const hilo = caja.querySelector('.hilo');
  const alternar = () => {
    const abierto = caja.classList.toggle('oculto') === false;
    document.body.classList.toggle('chat-abierto', abierto);
    if (abierto) caja.querySelector('input').focus();
  };
  btn.addEventListener('click', alternar);
  fondo.addEventListener('click', alternar);
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !caja.classList.contains('oculto')) alternar(); });
  caja.querySelector('header button').addEventListener('click', alternar);
  caja.querySelector('form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const inp = caja.querySelector('input');
    const p = inp.value.trim();
    if (!p) return;
    inp.value = '';
    hilo.insertAdjacentHTML('beforeend', `<div class="burbuja yo">${esc(p)}</div>`);
    const pensando = document.createElement('div');
    pensando.className = 'burbuja';
    pensando.textContent = '…';
    hilo.append(pensando);
    hilo.scrollTop = hilo.scrollHeight;
    try {
      const r = await api('/publico/asistente', { metodo: 'POST', datos: { pregunta: p, idioma: document.documentElement.lang } });
      // La respuesta de la IA se muestra como texto; los enlaces internos se vuelven clicables
      let html = esc(r.respuesta).replace(/(\/[a-z\-]+\.html(?:\?[\w=&]+)?)/g, '<a href="$1">$1</a>');
      if (r.enlaces) html += r.enlaces.map((x) => `<br><a href="${esc(x.u)}">${esc(x.t)} →</a>`).join('');
      pensando.innerHTML = html;
    } catch {
      pensando.textContent = 'No pude responder ahora. Intenta de nuevo o escríbenos en Contacto.';
    }
    hilo.scrollTop = hilo.scrollHeight;
  });
}

// Tarjeta de proyecto compacta (usada en inicio y en proyectos)
const TONOS = ['#A70D3C', '#DF3131', '#323232', '#7d0a2d'];
export function tarjetaProyecto(p, i = 0) {
  return `<a class="mini-p" href="/proyecto.html?id=${p.id}">
    <div class="mini-img" style="background:${TONOS[i % 4]}">${p.portada ? `<img src="${esc(p.portada)}" alt="" loading="lazy">` : ''}</div>
    <div class="mini-txt"><span class="etiqueta">${esc(p.tema)}</span><h3>${esc(p.titulo)}</h3>${p.anio ? `<small>${esc(p.anio)}</small>` : ''}</div>
  </a>`;
}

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

// Cuenta hacia arriba cuando las cifras entran en pantalla
export function animarCifras(raiz) {
  const els = raiz.querySelectorAll('[data-cifra]');
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pintar = (el, v) => (el.textContent = Math.round(v).toLocaleString('es-CO'));
  const correr = (el) => {
    const fin = Number(el.dataset.cifra) || 0;
    if (quieto || fin === 0) return pintar(el, fin);
    const t0 = performance.now(), dur = 1400;
    const paso = (t) => { const k = Math.min(1, (t - t0) / dur); pintar(el, fin * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(paso); };
    requestAnimationFrame(paso);
  };
  if (!('IntersectionObserver' in window)) return els.forEach(correr);
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { correr(e.target); io.unobserve(e.target); } }), { threshold: 0.4 });
  els.forEach((el) => io.observe(el));
}

// App instalable (PWA): registra el service worker; el botón del pie instala la app
// (Android/Chrome) o explica cómo hacerlo (iPhone y navegadores sin instalación directa).
let avisoInstalar = null;
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); avisoInstalar = e; });
export function prepararApp(boton, ayuda) {
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('/sw.js').catch(() => {});
  if (!boton) return;
  boton.addEventListener('click', async () => {
    if (avisoInstalar) {
      avisoInstalar.prompt();
      await avisoInstalar.userChoice;
      avisoInstalar = null;
      return;
    }
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
    const en = document.documentElement.lang === 'en';
    ayuda.textContent = ios
      ? (en ? 'On iPhone: tap Share, then “Add to Home Screen”.' : 'En iPhone: toca Compartir y luego “Agregar a inicio”.')
      : (en ? 'Open your browser menu (⋮) and choose “Install app” or “Add to Home screen”.' : 'Abre el menú del navegador (⋮) y elige “Instalar app” o “Agregar a pantalla principal”.');
    ayuda.classList.remove('oculto');
  });
}

// Si hay una sesión abierta, el enlace "Miembros" se cambia por un indicador discreto con el nombre
async function mostrarSesion(enc) {
  try {
    const r = await fetch('/api/auth/yo', { credentials: 'same-origin' });
    const { usuario } = await r.json();
    if (!usuario) return;
    const nombre = usuario.nombre.split(' ')[0];
    const ini = usuario.nombre.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase();
    const s = enc.querySelector('.sesion');
    s.querySelector('.avatar').textContent = ini;
    s.querySelector('b').textContent = nombre;
    s.setAttribute('aria-label', 'Sesión abierta: ' + usuario.nombre + '. Ir a mi panel');
    s.classList.remove('oculto');
    enc.querySelector('.miembros').classList.add('oculto');
    enc.classList.add('con-sesion');
    // En celular: solo el círculo con las iniciales, junto al selector de idioma
    const mini = document.createElement('a');
    mini.className = 'sesion-mini'; mini.href = '/app/'; mini.textContent = ini;
    mini.title = 'Ir a mi panel'; mini.setAttribute('aria-label', s.getAttribute('aria-label'));
    enc.querySelector('.idioma').before(mini);
  } catch {}
}
