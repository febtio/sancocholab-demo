// Service worker de SancochoLab: el sitio abre rápido y sigue visible sin conexión.
// - Páginas: primero la red; si no hay internet, la última copia guardada.
// - Estilos y scripts: primero la red (así cada cambio se ve de inmediato); sin conexión, la copia.
// - Fuentes, íconos e imágenes: primero la copia guardada.
// - /api nunca se guarda: los datos del área de miembros siempre son frescos.
const VERSION = 'scl-v2';
const BASE = ['/', '/css/estilo.css', '/js/comun.js', '/js/i18n.js', '/js/plantilla.js', '/manifest.webmanifest', '/iconos/icono-192.png',
  '/fuentes/oswald-latin-500-normal.woff2', '/fuentes/oswald-latin-700-normal.woff2', '/fuentes/inter-latin-400-normal.woff2'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(BASE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/')) return;
  if (r.mode === 'navigate') {
    // El área de miembros y la entrada nunca se guardan en el dispositivo
    const guardar = !/^\/(app|entrar)/.test(u.pathname);
    e.respondWith(fetch(r).then((res) => {
      if (guardar && res.ok && !res.redirected) { const copia = res.clone(); caches.open(VERSION).then((c) => c.put(r, copia)); }
      return res;
    })
      .catch(() => caches.match(r, { ignoreSearch: true }).then((m) => m || caches.match('/'))));
    return;
  }
  const estable = /^\/(fuentes|iconos|demo|img)\//.test(u.pathname);
  if (!estable) { // estilos y scripts: siempre la versión nueva si hay internet
    e.respondWith(fetch(r).then((res) => { if (res.ok) { const copia = res.clone(); caches.open(VERSION).then((c) => c.put(r, copia)); } return res; })
      .catch(() => caches.match(r)));
    return;
  }
  e.respondWith(caches.match(r).then((m) => {
    const red = fetch(r).then((res) => { if (res.ok) { const copia = res.clone(); caches.open(VERSION).then((c) => c.put(r, copia)); } return res; }).catch(() => m);
    return m || red;
  }));
});
