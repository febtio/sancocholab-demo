// Utilidades compartidas del sitio público y del panel.
import { iniciarIdioma, conectarSelector } from '/js/i18n.js';
import { icono } from '/js/plantilla.js';
export { icono };
export const esc = (v) =>
  String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];

export async function api(ruta, { metodo = 'GET', datos, form } = {}) {
  const op = { method: metodo, headers: {}, credentials: 'same-origin' };
  if (form) op.body = form;
  else if (datos !== undefined) { op.body = JSON.stringify(datos); op.headers['content-type'] = 'application/json'; }
  let r;
  try { r = await fetch('/api' + ruta, op); }
  catch { throw new Error('No hay conexión. Revisa tu internet e inténtalo de nuevo.'); }
  const tipo = r.headers.get('content-type') || '';
  const cuerpo = tipo.includes('json') ? await r.json() : await r.text();
  if (!r.ok) {
    const e = new Error((cuerpo && cuerpo.error) || 'El servicio no respondió. Inténtalo de nuevo en un momento.');
    e.estado = r.status;
    if (r.status === 401 && location.pathname.startsWith('/app/') && ruta !== '/auth/yo') {
      location.href = '/entrar?expiro=1&volver=' + encodeURIComponent(location.pathname + location.search);
    }
    throw e;
  }
  return cuerpo;
}

export const pesos = (n) => (n === null || n === undefined ? '—' : (n < 0 ? '-$' : '$') + Math.abs(Math.round(n)).toLocaleString('es-CO'));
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
// El encabezado y el pie ya vienen escritos en cada página (scripts/armar.mjs); aquí solo cobran vida.
export function montarSitio() {
  const enc = $('.enc'), pie = $('.pie');
  avisarSiFalla();
  const bm = enc.querySelector('.boton-menu');
  const abrir = (si) => {
    enc.classList.toggle('abierto', si);
    document.body.classList.toggle('sin-scroll', si);
    bm.setAttribute('aria-expanded', si);
    bm.setAttribute('aria-label', si ? 'Cerrar menú' : 'Abrir menú');
    for (const el of [$('main'), pie]) el.inert = si; // con el menú abierto, el teclado no se va a la página de atrás
    if (si) enc.style.setProperty('--alto-enc', enc.getBoundingClientRect().bottom + 'px');
  };
  bm.addEventListener('click', () => abrir(!enc.classList.contains('abierto')));
  enc.querySelectorAll('.cajon a').forEach((x) => x.addEventListener('click', () => abrir(false)));
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && enc.classList.contains('abierto')) { abrir(false); bm.focus(); } });
  addEventListener('resize', () => { if (innerWidth > 900 && enc.classList.contains('abierto')) abrir(false); });
  addEventListener('scroll', () => enc.classList.toggle('con-borde', scrollY > 10), { passive: true });
  prepararApp(pie.querySelector('.pie-instalar'), pie.querySelector('.pie-ayuda'));
  if (matchMedia('(display-mode: standalone)').matches || navigator.standalone) pie.querySelector('.pie-app').remove();
  montarAsistente();
  conectarSelector(enc);
  mostrarSesion(enc);
  iniciarIdioma();
}

// Si la información no carga (sin internet, servidor caído), la página lo dice en vez de quedarse vacía
function avisarSiFalla() {
  let avisado = false;
  const avisar = () => {
    if (avisado) return;
    avisado = true;
    const d = document.createElement('div');
    d.className = 'cont aviso-falla';
    d.setAttribute('role', 'alert');
    d.innerHTML = '<p><b>No pudimos cargar la información.</b> <span>Revisa tu conexión e inténtalo de nuevo.</span></p><button type="button" class="btn peq">Reintentar</button>';
    d.querySelector('button').addEventListener('click', () => location.reload());
    ($('main .cabecera-pag') || $('main').firstElementChild).after(d);
    $$('.cargando').forEach((e) => e.classList.remove('cargando'));
  };
  addEventListener('unhandledrejection', avisar);
  addEventListener('error', (e) => { if (e.error) avisar(); });
}

// Revisa un formulario en el navegador y explica cada error junto a su campo
export function revisarFormulario(form) {
  const en = document.documentElement.lang === 'en';
  let primero = null;
  for (const c of form.elements) {
    if (!c.name || !c.willValidate) continue;
    const caja = c.closest('label') || c.parentElement;
    caja.querySelector('.error-campo')?.remove();
    c.removeAttribute('aria-invalid');
    c.removeAttribute('aria-describedby');
    if (c.checkValidity()) continue;
    const m = c.type === 'checkbox' ? (en ? 'Please tick this box to continue.' : 'Marca esta casilla para continuar.')
      : c.validity.valueMissing ? (en ? 'Please fill in this field.' : 'Completa este campo.')
      : c.type === 'email' ? (en ? 'Check the email, e.g. ana@email.com' : 'Revisa el correo. Ejemplo: ana@correo.com')
      : (en ? 'Please check this field.' : 'Revisa este campo.');
    const s = document.createElement('small');
    s.className = 'error-campo'; s.id = 'err-' + c.name; s.textContent = m; s.setAttribute('data-sin-traducir', '');
    caja.append(s);
    c.setAttribute('aria-invalid', 'true');
    c.setAttribute('aria-describedby', s.id);
    primero ||= c;
  }
  primero?.focus();
  return !primero;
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
    if (abierto) caja.querySelector('input').focus(); else btn.focus();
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
      let html = esc(r.respuesta).replace(/(\/(?:nosotros|programas|proyectos?|agenda|impacto|apoyanos|contacto|entrar)(?:\?[\w=&]+)?)(?![\w-])/g, '<a href="$1">$1</a>');
      if (r.enlaces) html += r.enlaces.map((x) => `<br><a href="${esc(x.u)}">${esc(x.t)} →</a>`).join('');
      pensando.innerHTML = html;
    } catch (err) {
      pensando.textContent = err.estado === 429 ? err.message : 'No pude responder ahora. Intenta de nuevo o escríbenos en Contacto.';
    }
    hilo.scrollTop = hilo.scrollHeight;
  });
}

// Tarjeta de proyecto compacta (usada en inicio y en proyectos)
const TONOS = ['#A70D3C', '#DF3131', '#323232', '#7d0a2d'];
export function tarjetaProyecto(p, i = 0) {
  return `<a class="mini-p" href="/proyecto?id=${p.id}">
    <div class="mini-img" style="background:${TONOS[i % 4]}">${p.portada ? `<img src="${esc(p.portada)}" alt="" width="480" height="270" loading="lazy">` : ''}</div>
    <div class="mini-txt"><span class="etiqueta">${esc(p.tema)}</span><h3 data-sin-traducir>${esc(p.titulo)}</h3>${p.anio ? `<small>${esc(p.anio)}</small>` : ''}</div>
  </a>`;
}

// Cuenta hacia arriba cuando las cifras entran en pantalla
export function animarCifras(raiz) {
  const els = raiz.querySelectorAll('[data-cifra]');
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pintar = (el, v) => (el.textContent = Math.round(v).toLocaleString('es-CO'));
  const correr = (el) => {
    const fin = Number(el.dataset.cifra) || 0;
    if (quieto || fin === 0) return pintar(el, fin);
    let dur = 1400;
    let t0 = null; // se toma del primer cuadro: así nunca hay valores negativos
    const paso = (t) => { t0 ??= t; const k = Math.min(1, Math.max(0, dur ? (t - t0) / dur : 1)); pintar(el, fin * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(paso); };
    requestAnimationFrame(paso);
    setTimeout(() => { dur = 0; pintar(el, fin); }, dur + 300); // si el equipo es lento, la cifra correcta aparece igual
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
