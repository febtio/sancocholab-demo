// Escribe el encabezado, el pie y los datos para compartir dentro de cada página pública.
// Así la página se ve completa desde el primer instante, sin saltos, y los buscadores la leen bien.
// Uso: node scripts/armar.mjs (los generadores de páginas lo llaman solos). Se puede repetir sin problema.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { encabezado, pie } from '../public/js/plantilla.js';

const RAIZ = new URL('../public/', import.meta.url);
const SITIO = process.env.SITIO || 'https://sancocholab-demo.pages.dev'; // cambiar al dominio definitivo al migrar
const anio = new Date().getFullYear();
const marca = (n, html) => `<!--${n}-->\n${html}\n<!--/${n}-->`;
const quitar = (s, n) => s.replace(new RegExp(`<!--${n}-->[\\s\\S]*?<!--/${n}-->\\n?`, 'g'), '');

let n = 0;
for (const f of readdirSync(RAIZ).filter((x) => x.endsWith('.html'))) {
  const u = new URL(f, RAIZ);
  let s = readFileSync(u, 'utf8');
  for (const m of ['compartir', 'encabezado', 'pie']) s = quitar(s, m);
  const ruta = f === 'index.html' ? '/' : '/' + f.replace('.html', '');
  const titulo = s.match(/<title>(.*?)<\/title>/)[1];
  const desc = s.match(/<meta name="description" content="(.*?)">/)?.[1] || '';
  s = s.replace('<link rel="stylesheet" href="/css/estilo.css">', marca('compartir', [
    `<meta property="og:type" content="website">`, `<meta property="og:site_name" content="SancochoLab">`, `<meta property="og:locale" content="es_CO">`,
    `<meta property="og:title" content="${titulo}">`, `<meta property="og:description" content="${desc}">`, `<meta property="og:url" content="${SITIO}${ruta}">`,
    `<meta property="og:image" content="${SITIO}/img/compartir.png">`, `<meta property="og:image:width" content="1200">`, `<meta property="og:image:height" content="630">`,
    `<meta property="og:image:alt" content="SancochoLab: cocinamos comunidad">`, `<meta name="twitter:card" content="summary_large_image">`,
    `<link rel="preload" href="/fuentes/oswald-latin-700-normal.woff2" as="font" type="font/woff2" crossorigin>`,
    `<link rel="preload" href="/fuentes/inter-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>`,
  ].join('\n')) + '\n<link rel="stylesheet" href="/css/estilo.css">');
  if (f !== 'entrar.html') {
    s = s.replace('<body>\n', '<body>\n' + marca('encabezado', encabezado(ruta)) + '\n').replace('</main>\n', '</main>\n' + marca('pie', pie(anio)) + '\n');
    if (!s.includes('<!--pie-->') || !s.includes('<!--encabezado-->')) throw new Error(f + ': no se pudo escribir el encabezado o el pie');
  }
  writeFileSync(u, s);
  n++;
}
const PUBLICAS = ['/', '/nosotros', '/programas', '/proyectos', '/agenda', '/impacto', '/apoyanos', '/contacto', '/privacidad'];
writeFileSync(new URL('sitemap.xml', RAIZ), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${PUBLICAS.map((p) => `  <url><loc>${SITIO}${p}</loc></url>`).join('\n')}\n</urlset>\n`);
writeFileSync(new URL('robots.txt', RAIZ), `User-agent: *\nDisallow: /app/\nDisallow: /api/\nSitemap: ${SITIO}/sitemap.xml\n`);
console.log('páginas armadas:', n);
