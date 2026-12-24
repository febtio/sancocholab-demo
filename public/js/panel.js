// Estructura común del área de miembros: exige sesión y arma el menú según el rol.
import { api, esc, $, $$, icono, prepararApp } from '/js/comun.js';

const MENU = [
  ['/app/', 'Inicio', null, 'casa'],
  ['/app/ollas', 'Ollas comunitarias', ['ollas.propias', 'ollas.ver_todas'], 'olla'],
  ['/app/proyectos', 'Proyectos', ['proyectos.propios'], 'brote'],
  ['/app/fotos', 'Fotos por aprobar', ['medios.revisar'], 'foto'],
  ['/app/reportes', 'Reportes de gastos', ['reportes.ver'], 'grafica'],
  ['/app/agenda', 'Agenda', ['agenda.gestionar'], 'calendario'],
  ['/app/mensajes', 'Mensajes', ['mensajes.ver'], 'mensaje'],
  ['/app/usuarios', 'Usuarios y roles', ['usuarios.gestionar'], 'personas'],
  ['/app/cuenta', 'Mi cuenta', null, 'usuario'],
];

export async function iniciarPanel() {
  let yo;
  try {
    yo = await api('/auth/yo');
  } catch {
    yo = { usuario: null };
  }
  if (!yo.usuario) {
    location.href = '/entrar?volver=' + encodeURIComponent(location.pathname + location.search);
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
      <button class="menu-movil" aria-expanded="false" aria-controls="menu-panel"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg><span>Menú</span></button>
    </div>
    <div class="desplegable" id="menu-panel">
    <nav aria-label="Menú del área de miembros">
      ${MENU.filter(([, , req]) => !req || req.some(tiene))
        .map(([u, t, , ic]) => `<a href="${u}"${aqui === u || (u === '/app/' && aqui === '/app/index.html') || (aqui === '/app/olla' && u === '/app/ollas') || (aqui === '/app/proyecto' && u === '/app/proyectos') ? ' aria-current="page"' : ''}>${icono(ic)}<span>${t}</span></a>`).join('')}
    </nav>
    <a class="volver-sitio" href="/">← Volver al sitio web</a>
    <div class="quien"><div><b>${esc(yo.usuario.nombre)}</b>${esc(yo.rol.nombre)}</div>
      <button class="btn blanco peq" id="salir">Cerrar sesión</button></div>
    </div>`;
  const panel = $('.panel');
  panel.prepend(lateral);
  const bm = lateral.querySelector('.menu-movil');
  const abrir = (si) => {
    lateral.classList.toggle('abierto', si);
    document.body.classList.toggle('sin-scroll', si);
    bm.setAttribute('aria-expanded', si);
    bm.querySelector('span').textContent = si ? 'Cerrar' : 'Menú';
  };
  bm.addEventListener('click', () => abrir(!lateral.classList.contains('abierto')));
  addEventListener('keydown', (e) => { if (e.key === 'Escape') abrir(false); });
  prepararApp();
  $('#salir').addEventListener('click', async () => {
    await api('/auth/salir', { metodo: 'POST' });
    location.href = '/entrar';
  });
  // En celular las tablas se muestran como tarjetas: cada celda lleva el nombre de su columna
  const etiquetar = () => $$('.contenido table').forEach((t) => {
    const cab = [...t.querySelectorAll('thead th')].map((th) => (th.querySelector('.sr') ? '' : th.textContent.trim()));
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

// Pregunta antes de hacer algo delicado
export function confirmar(titulo, detalle, si, alAceptar, alCancelar) {
  const d = dialogo(`<h2>${esc(titulo)}</h2><p>${esc(detalle)}</p><div class="fila-acc"><button type="button" class="btn" data-si>${esc(si)}</button><button type="button" class="btn sec" data-cerrar-dialogo>Cancelar</button></div>`);
  let hecho = false;
  d.querySelector('[data-si]').addEventListener('click', () => { hecho = true; d.close(); alAceptar(); });
  d.addEventListener('close', () => { if (!hecho) alCancelar?.(); });
}

// Si algo falla al cargar o guardar, se avisa en vez de quedarse sin respuesta
addEventListener('unhandledrejection', (e) => {
  if (e.reason?.message === 'sin sesión' || e.reason?.estado === 401) return;
  const c = $('.contenido');
  if (!c || c.querySelector('.aviso-falla')) return;
  const t = e.reason?.estado ? e.reason.message : 'No pudimos completar la acción. Revisa tu conexión e inténtalo de nuevo.';
  if (c.querySelector('[role=status]')?.textContent === 'Cargando…') c.innerHTML = '';
  c.insertAdjacentHTML('afterbegin', `<div class="msj error aviso-falla" role="alert">${esc(t)} <a href="">Recargar</a></div>`);
});

// Reemplazos de los antiguos manejadores en línea (la CSP no permite onclick/onerror en el HTML)
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-cerrar-dialogo]');
  if (b) b.closest('dialog')?.close();
});
document.addEventListener('error', (e) => {
  const img = e.target;
  if (img.tagName === 'IMG' && img.dataset.respaldo) img.replaceWith(document.createTextNode(img.dataset.respaldo));
}, true);
