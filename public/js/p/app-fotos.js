// Script de la página /app/fotos.html (generado por scripts/extraer_scripts.py)
import { api, esc, pesos, fecha, numero, mensaje, comprimirImagen, $, $$ } from '/js/comun.js';
import { iniciarPanel, estado, dialogo, confirmar, ESTADOS_OLLA, ESTADOS_PROYECTO } from '/js/panel.js';
import { pintarMedios } from '/js/medios.js';
const ctx = await iniciarPanel();
const C = $('#contenido');
const qs = new URLSearchParams(location.search);
async function cargar() {
  const d = await api('/medios/pendientes');
  C.innerHTML = `<h1>Fotos y videos por aprobar</h1>
    <p class="nota" style="margin:0">Revisa que tengan autorización de imagen, que no expongan a menores sin permiso y que representen bien a la comunidad.</p>
    ${d.medios.length ? `<div class="galeria" style="grid-template-columns:repeat(auto-fill,minmax(260px,1fr))">${d.medios.map((m) => `
      <div class="tarjeta" style="padding:14px;display:grid;gap:8px">
        ${m.tipo === 'foto' ? `<img src="${esc(m.url)}" alt="${esc(m.descripcion || 'Foto')}" style="border-radius:12px;aspect-ratio:4/3;object-fit:cover">` : `<iframe class="video" src="${esc(m.url_video)}" title="Video" allowfullscreen></iframe>`}
        <span class="nota">${m.entidad === 'olla' ? 'Olla' : 'Proyecto'}: <b>${esc(m.entidad_nombre || '')}</b><br>Subido por ${esc(m.subido_por_nombre || '')} · ${fecha(m.creado_en)}
        ${m.tipo === 'foto' ? `<br>${m.autorizacion_imagen ? '✓ Declaró tener autorización de imagen' : '⚠ Sin declaración de autorización'}` : ''}</span>
        ${m.descripcion ? `<span>${esc(m.descripcion)}</span>` : ''}
        <div class="fila-acc"><button class="btn ok peq" data-d="aprobado" data-id="${m.id}">Publicar</button><button class="btn sec peq" data-d="rechazado" data-id="${m.id}">Rechazar</button></div>
      </div>`).join('')}</div>` : '<div class="vacio">No hay fotos ni videos pendientes.</div>'}`;
  $$('[data-d]').forEach((b) => b.addEventListener('click', async () => {
    await api(`/medios/${b.dataset.id}/revision`, { metodo: 'PUT', datos: { decision: b.dataset.d } }); cargar();
  }));
}
if (!ctx.tiene('medios.revisar')) C.innerHTML = '<div class="msj error">Tu rol no tiene acceso a esta sección.</div>'; else cargar();
