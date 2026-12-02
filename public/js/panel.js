// Estructura común del área de miembros: exige sesión y arma el menú según el rol.
import { api, esc, $, $$ } from '/js/comun.js';

const MENU = [
  ['/app/', 'Inicio', null],
  ['/app/ollas.html', 'Ollas comunitarias', ['ollas.propias', 'ollas.ver_todas']],
  ['/app/proyectos.html', 'Proyectos', ['proyectos.propios']],
  ['/app/fotos.html', 'Fotos por aprobar', ['medios.revisar']],
  ['/app/reportes.html', 'Reportes de gastos', ['reportes.ver']],
  ['/app/mensajes.html', 'Mensajes', ['mensajes.ver']],
  ['/app/usuarios.html', 'Usuarios y roles', ['usuarios.gestionar']],
  ['/app/cuenta.html', 'Mi cuenta', null],
];

export async function iniciarPanel() {
  let yo;
  try {
    yo = await api('/auth/yo');
  } catch {
    yo = { usuario: null };
  }
  if (!yo.usuario) {
    location.href = '/entrar.html?volver=' + encodeURIComponent(location.pathname + location.search);
    throw new Error('sin sesión');
  }
  const caps = new Set(yo.capacidades);
  const tiene = (c) => caps.has(c);
  const aqui = location.pathname;
  const lateral = document.createElement('aside');
  lateral.className = 'lateral';
  lateral.innerHTML = `
    <div class="barra-sup">
      <a class="logo" href="/"><div class="sello" aria-hidden="true">SCL</div><span>SancochoLab</span></a>
      <button class="menu-movil" aria-expanded="false" aria-controls="menu-panel">Menú</button>
    </div>
    <div class="desplegable" id="menu-panel">
    <nav aria-label="Menú del área de miembros">
      ${MENU.filter(([, , req]) => !req || req.some(tiene))
        .map(([u, t]) => `<a href="${u}"${aqui === u || (u === '/app/' && aqui === '/app/index.html') ? ' aria-current="page"' : ''}>${t}</a>`).join('')}
    </nav>
    <a class="volver-sitio" href="/">← Volver al sitio web</a>
    <div class="quien"><b>${esc(yo.usuario.nombre)}</b>${esc(yo.rol.nombre)}<br>
      <button class="btn blanco peq" id="salir">Cerrar sesión</button></div>
    </div>`;
  const panel = $('.panel');
  panel.prepend(lateral);
  const bm = lateral.querySelector('.menu-movil');
  bm.addEventListener('click', () => {
    const abierto = lateral.classList.toggle('abierto');
    bm.setAttribute('aria-expanded', abierto);
    bm.textContent = abierto ? 'Cerrar' : 'Menú';
  });
  $('#salir').addEventListener('click', async () => {
    await api('/auth/salir', { metodo: 'POST' });
    location.href = '/entrar.html';
  });
  // En celular las tablas se muestran como tarjetas: cada celda lleva el nombre de su columna
  const etiquetar = () => $$('.contenido table').forEach((t) => {
    const cab = [...t.querySelectorAll('thead th')].map((th) => th.textContent.trim());
    t.querySelectorAll('tbody tr').forEach((tr) => [...tr.children].forEach((td, i) => {
      if (!td.hasAttribute('data-et')) td.setAttribute('data-et', cab[i] || '');
    }));
  });
  new MutationObserver(etiquetar).observe($('.contenido'), { childList: true, subtree: true });
  return { usuario: yo.usuario, rol: yo.rol, tiene };
}

export const ESTADOS_OLLA = {
  borrador: 'Borrador', presupuesto_enviado: 'Presupuesto por aprobar', presupuesto_aprobado: 'Presupuesto aprobado',
  realizada: 'Realizada', en_revision: 'Gastos en revisión', cerrada: 'Cerrada', cancelada: 'Cancelada',
};
export const ESTADOS_PROYECTO = { borrador: 'Borrador', en_revision: 'En revisión', publicado: 'Publicado', devuelto: 'Devuelto', archivado: 'Archivado' };
export const estado = (clave, nombres) => `<span class="estado ${esc(clave)}">${esc(nombres[clave] || clave)}</span>`;

export function dialogo(html) {
  const d = document.createElement('dialog');
  d.innerHTML = `<div class="cuerpo">${html}</div>`;
  document.body.append(d);
  d.addEventListener('close', () => d.remove());
  d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
  d.showModal();
  return d;
}
